"""Verify that pregame averages use only information available before game day."""
import os
from contextlib import closing
from pathlib import Path
import sqlite3
import tempfile
import unittest

APP = Path(os.environ.get('BLEAGUE_APP_UNDER_TEST', Path(__file__).resolve().parents[1] / 'eff_app/app.py'))
ns = {'__file__': str(APP), '__name__': 'pregame_average_tests'}
exec(compile(APP.read_text(), str(APP), 'exec'), ns)

class PregameAverageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.db = Path(self.tmp.name) / 'stats.db'
        with closing(sqlite3.connect(self.db)) as con, con:
            con.executescript('''
                CREATE TABLE games(schedule_key INTEGER PRIMARY KEY,game_date TEXT,league TEXT);
                CREATE TABLE player_period_stats(schedule_key INTEGER,player_id TEXT,period INTEGER,
                  minutes_seconds INTEGER,points INTEGER,assists INTEGER,blocks INTEGER,steals INTEGER,
                  fouls_drawn INTEGER,total_rebounds INTEGER,turnovers INTEGER,blocks_received INTEGER,
                  fouls INTEGER,fga INTEGER,fgm INTEGER,fta INTEGER,ftm INTEGER);
            ''')

    def add(self, key, date, points, league='L', player='p', minutes=60, period=0, stats=None):
        with closing(sqlite3.connect(self.db)) as con, con:
            con.execute('INSERT INTO games VALUES (?,?,?)', (key,date,league))
            con.execute('INSERT INTO player_period_stats VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)',
                        (key,player,period,minutes,points,*(stats or [0]*12)))

    def test_cutoff_season_league_appearance_and_eff_formula(self):
        # EFF = 20+3+2+1+3+8-2-1-2-(10-5)-(3-2) = 26.
        self.add(1,'2026-09-01',20,stats=[3,2,1,3,8,2,1,2,10,5,3,2])
        self.add(2,'2026-09-02',10)
        self.add(3,'2026-09-03',999)
        self.add(4,'2026-09-04',1000)
        self.add(5,'2026-06-30',500)
        self.add(6,'2026-09-02',500,minutes=0)
        self.add(7,'2026-09-02',500,period=1)
        self.add(8,'2026-09-02',90,league='OTHER')
        result=ns['get_pregame_averages'](self.db,'2026-09-03')
        self.assertEqual(result[('p','L')], {'pregame_efficiency':18.0,'pregame_games_played':2})
        self.assertEqual(result[('p','OTHER')]['pregame_efficiency'],90)

    def test_no_prior_data_is_distinct_from_zero(self):
        self.add(1,'2026-09-01',0)
        self.assertEqual(ns['get_pregame_averages'](self.db,'2026-09-01'),{})
        self.assertEqual(ns['get_pregame_averages'](self.db,'2026-09-02')[('p','L')]['pregame_efficiency'],0)

    def test_january_uses_previous_july_season_start(self):
        self.add(1,'2025-06-30',999)
        self.add(2,'2025-07-01',12)
        self.add(3,'2026-01-01',100)
        self.assertEqual(ns['get_pregame_averages'](self.db,'2026-01-01')[('p','L')]['pregame_efficiency'],12)
