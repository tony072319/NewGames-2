#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""设定查询的数组参数、逐项结果及全量预校验。"""

import sys
import unittest
from pathlib import Path
from unittest.mock import call, patch

SCRIPTS = Path(__file__).resolve().parents[1]
if str(SCRIPTS) not in sys.path:
    sys.path.insert(0, str(SCRIPTS))

from engine import setting  # noqa: E402


class SettingQueryTest(unittest.TestCase):
    def setUp(self):
        slot = patch("engine._dq.set_slot")
        slot.start()
        self.addCleanup(slot.stop)
        query = patch("engine._dq.query_setting")
        self.query = query.start()
        self.addCleanup(query.stop)
        self.query.side_effect = lambda name: {"类型": "人物", "人物": {"名称": name}}

    def test_queries_multiple_people_and_faction_in_order(self):
        self.query.side_effect = [
            {"类型": "人物", "人物": {"名称": "人物甲"}},
            {"类型": "人物", "人物": {"名称": "人物乙"}},
            {"类型": "门派", "门派": {"名称": "武当派"}},
        ]
        result = setting({"槽位": 0, "目标": ["人物甲", "人物乙", "武当派"]})
        self.assertEqual(result, {"结果": [
            {"目标": "人物甲", "类型": "人物", "人物": {"名称": "人物甲"}},
            {"目标": "人物乙", "类型": "人物", "人物": {"名称": "人物乙"}},
            {"目标": "武当派", "类型": "门派", "门派": {"名称": "武当派"}},
        ]})
        self.assertEqual(self.query.call_args_list, [call("人物甲"), call("人物乙"), call("武当派")])

    def test_single_element_array_keeps_batch_result_shape(self):
        result = setting({"槽位": 0, "目标": ["人物甲"]})
        self.assertEqual(result, {"结果": [
            {"目标": "人物甲", "类型": "人物", "人物": {"名称": "人物甲"}},
        ]})
        self.query.assert_called_once_with("人物甲")

    def test_missing_target_does_not_block_other_results(self):
        self.query.side_effect = [
            {"类型": "人物", "人物": {"名称": "人物甲"}},
            {"错误": "未找到【未知人物】"},
            {"类型": "人物", "人物": {"名称": "人物乙"}},
        ]
        result = setting({"槽位": 0, "目标": ["人物甲", "未知人物", "人物乙"]})
        self.assertNotIn("错误", result)
        self.assertEqual(result["结果"][1], {"目标": "未知人物", "错误": "未找到【未知人物】"})
        self.assertEqual(result["结果"][2]["人物"]["名称"], "人物乙")
        self.assertEqual(self.query.call_count, 3)

    def test_trims_names_and_preserves_duplicate_targets(self):
        result = setting({"槽位": 0, "目标": [" 人物甲 ", "人物乙", "人物甲"]})
        self.assertEqual([entry["目标"] for entry in result["结果"]], ["人物甲", "人物乙", "人物甲"])
        self.assertEqual(self.query.call_args_list, [call("人物甲"), call("人物乙"), call("人物甲")])

    def test_invalid_targets_are_rejected_before_any_query(self):
        invalid = [None, "人物甲", [], [""], [" \t\n"], [1], ["人物甲", None],
                   ["人物甲", False], ["人物甲", []], ["人物甲", {}]]
        for targets in invalid:
            with self.subTest(targets=targets):
                self.query.reset_mock()
                result = setting({"槽位": 0, "目标": targets})
                self.assertIn("错误", result)
                self.query.assert_not_called()

    def test_missing_targets_are_rejected_without_querying(self):
        self.assertIn("错误", setting({"槽位": 0}))
        self.query.assert_not_called()


if __name__ == "__main__":
    unittest.main()
