"""Vérifications des adaptateurs sans données externes."""
import unittest
from offer import seconds, services
from streets import blocked, directions
from places import anchor
import numpy as np


class TestAdapters(unittest.TestCase):
    def test_calendar(self):
        day='20270105'
        base=[dict(service_id='A',start_date=day,end_date=day,tuesday='1')]
        exceptions=[dict(service_id='A',date=day,exception_type='2'),
                    dict(service_id='B',date=day,exception_type='1')]
        self.assertEqual(services(base,exceptions,day),{'B'})
        self.assertEqual(seconds('25:02:12'),90132)
        with self.assertRaises(ValueError):
            seconds('24:75:00')

    def test_access(self):
        def way(**kw):
            return directions(dict(highway='residential',**kw),{'residential'})
        self.assertEqual(way(oneway='yes'),3)
        self.assertEqual(way(**{'oneway:foot':'-1'}),2)
        self.assertEqual(way(**{'foot:forward':'no'}),2)
        self.assertEqual(way(access='private'),0)
        self.assertEqual(way(foot='yes',access='private'),3)
        self.assertEqual(way(foot='use_sidepath'),0)
        self.assertEqual(way(**{'foot:conditional':'yes @ (Mo)'}),0)
        self.assertTrue(blocked({'barrier':'wall'}))

    def test_weighted(self):
        self.assertIsNone(anchor([]))
        self.assertIsNone(anchor([(0,np.array([1.,2.]),'a')]))
        x=anchor([(20,np.array([1.,2.]),'a'),(100,np.array([3.,4.]),'b')])
        self.assertEqual(list(x),[3.,4.])


if __name__=='__main__':
    unittest.main()
