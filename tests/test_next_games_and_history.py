import os
from pathlib import Path
import sqlite3
from contextlib import closing
from datetime import date
import tempfile
from types import SimpleNamespace
import unittest
from urllib.parse import urlparse,parse_qs
from bs4 import BeautifulSoup

APP = Path(os.environ.get('BLEAGUE_APP_UNDER_TEST',Path(__file__).resolve().parents[1]/'eff_app/app.py'))

def load():
    ns={'__name__':'next_game_tests','__file__':str(APP)}
    exec(compile(APP.read_text(),str(APP),'exec'),ns)
    return ns

class NextScheduleTests(unittest.TestCase):
    def setUp(self):
        self.ns=load();self.requests=[]
    def configure(self,calendar,invalid=False):
        def fetch(url):
            q=parse_qs(urlparse(url).query);self.requests.append(q)
            days=calendar.get((int(q['year'][0]),int(q['mon'][0]),q['tab'][0]),[])
            text=''.join(f'<i data-date="{day}"></i>' for day in days)
            return (text or ('broken' if invalid else '該当するデータはございません。')).encode()
        parser=SimpleNamespace(fetch_url=fetch,BeautifulSoup=BeautifulSoup,
            schedule_page_dates=lambda soup,year:({x['data-date'] for x in soup.select('[data-date]')},set()))
        self.ns['get_parser_module']=lambda:parser
        self.ns['get_games_on_date']=lambda target,league:[{'date':target.isoformat(),'league':league}]
    def test_month_and_year_rollover_and_cache(self):
        self.configure({(2027,1,'1'):['2027-01-02'],(2027,1,'2'):['2027-01-05']})
        result=self.ns['get_next_game_day']('all',date(2026,12,31))
        self.assertEqual(result['game_date'],'2027-01-02')
        calls=len(self.requests)
        self.assertEqual(self.ns['get_next_game_day']('all',date(2026,12,31)),result)
        self.assertEqual(len(self.requests),calls)
        self.assertEqual(self.ns['get_next_game_day']('B.ONE',date(2026,12,31))['game_date'],'2027-01-05')
    def test_today_is_included_but_past_days_are_excluded(self):
        self.configure({(2026,12,'1'):['2026-12-26','2026-12-27','2026-12-30']})
        self.assertEqual(self.ns['get_next_game_day']('B.PREMIER',date(2026,12,27))['game_date'],'2026-12-27')
        self.assertEqual(self.ns['get_next_game_day']('B.PREMIER',date(2026,12,28))['game_date'],'2026-12-30')
    def test_invalid_response_is_not_treated_as_no_games(self):
        self.configure({},invalid=True)
        with self.assertRaises(RuntimeError):self.ns['get_next_game_day']('all',date(2026,12,27))
        self.assertEqual(self.ns['NEXT_SCHEDULE_CACHE'],{})
    def test_no_published_schedule(self):
        self.configure({})
        self.assertEqual(self.ns['get_next_game_day']('all',date(2026,12,27)),{'game_date':None,'games':[]})

class PreviousAppearanceTests(unittest.TestCase):
    def test_team_latest_game_dnp_missing_transfer_cutoff_and_league(self):
        ns=load()
        with tempfile.TemporaryDirectory() as tmp:
            db=Path(tmp)/'test.db'
            with closing(sqlite3.connect(db)) as con,con:
                con.executescript('CREATE TABLE games(schedule_key INTEGER,game_date TEXT,league TEXT,home_team_name TEXT,away_team_name TEXT,home_score INTEGER,away_score INTEGER);CREATE TABLE player_period_stats(schedule_key INTEGER,player_id TEXT,team_name TEXT,period INTEGER,minutes_seconds INTEGER,efficiency INTEGER);')
                games=[(1,'2026-06-30','L','A','B',80,70),(2,'2026-09-01','L','A','B',80,70),(3,'2026-09-04','L','A','B',80,70),(4,'2026-09-05','L','A','B',80,70),(5,'2026-09-06','L','A','B',80,70),(6,'2026-09-03','OTHER','A','B',80,70),(7,'2026-09-04','L','C','D',80,70), (8,'2026-07-01','L','A','B',80,70), (9,'2026-07-02','L','A','B',80,70), (10,'2026-07-03','L','A','B',80,70), (11,'2026-07-04','L','A','B',80,70)]
                con.executemany('INSERT INTO games VALUES (?,?,?,?,?,?,?)',games)
                con.executemany('INSERT INTO player_period_stats VALUES (?,?,?,?,?,?)',[(1,'p','A',0,60,999),(2,'p','A',0,60,30),(3,'p','A',0,0,0),(3,'q','A',0,60,0),(3,'q','A',1,60,900),(4,'p','A',0,60,100),(5,'p','A',0,60,200),(6,'p','A',0,60,90), (8,'p','A',0,60,1000), (9,'q','A',0,60,50), (10,'q','A',0,60,50), (11,'p','A',0,60,60)])
            players=[{'player_id':pid,'league':league,'team_name':team} for pid,league,team in [('p','L','A'),('q','L','A'),('absent','L','A'),('p','OTHER','A'),('p','L','C'),('p','L','NEW')]]
            result=ns['get_previous_games'](db,'2026-09-05',players)
            self.assertIsNone(result[('p','L','A')]['previous_efficiency'])
            self.assertEqual(result[('p','L','A')]['previous_game_date'],'2026-09-04')
            self.assertEqual(result[('q','L','A')]['previous_efficiency'],0)
            self.assertEqual(result[('p','L','A')]['previous_game_status'], 'did_not_play')
            self.assertEqual(result[('p','L','A')]['recent_team_games'], 5)
            self.assertEqual(result[('p','L','A')]['recent_team_games_played'], 2)
            self.assertEqual(result[('q','L','A')]['recent_team_games_played'], 3)
            self.assertEqual(result[('p','L','C')]['previous_game_status'], 'missing_stats')
            self.assertEqual(result[('p','L','C')]['recent_team_games_missing_stats'], 1)
            self.assertEqual(result[('p','OTHER','A')]['recent_team_games'], 1)
            self.assertIsNone(result[('absent','L','A')]['previous_efficiency'])
            self.assertEqual(result[('p','OTHER','A')]['previous_efficiency'],90)
            self.assertIsNone(result[('p','L','C')]['previous_efficiency'])
            self.assertEqual(result[('p','L','NEW')]['previous_game_status'],'no_record')
            self.assertIsNone(ns['get_previous_games'](db,'2026-07-01',players)[('p','L','A')]['previous_efficiency'])
