import unittest
from copy import deepcopy

from domain import analyse, EXAMPLE


class QueueTests(unittest.TestCase):
    def test_review_does_not_clear(self):
        result = analyse(EXAMPLE)
        self.assertEqual(result["source_queue"][0]["claim_ids"], ["claim-referral", "claim-routine"])
        self.assertEqual(result["affected_with_review_edits"], ["claim-routine"])
        self.assertEqual(result["claims_without_changed_source"], ["claim-edited"])

    def test_missing_and_unlinked(self):
        data = deepcopy(EXAMPLE)
        data["source_changes"].append({"id": "missing", "reasons": ["SOURCE_NOT_OBSERVED"]})
        first = analyse(data)["source_queue"][0]
        self.assertEqual(first["id"], "missing")
        self.assertEqual(first["claim_ids"], [])

    def test_unexplained_dependency(self):
        with self.assertRaises(ValueError):
            analyse(dict(EXAMPLE, source_changes=[]))
