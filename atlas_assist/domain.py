"""Organise existing Source Watch observations into a human review queue."""

import re

DESCRIPTION = (
    "Group a fictional Source Watch report by changed source. Supply source_changes "
    "(id, reasons), affected_claims (id, changed_source_ids) and the IDs of review edits. "
    "Keep removed dependencies, unlinked sources and claim-only changes visible."
)
ID = {"type": "string", "minLength": 1, "maxLength": 80}
IDS = {"type": "array", "items": ID, "maxItems": 32}
REASON = {"type": "string", "enum": [
    "SOURCE_ADDED", "SOURCE_REMOVED", "SOURCE_RECORD_CHANGED",
    "SOURCE_NOT_OBSERVED", "SOURCE_BYTES_CHANGED",
]}
SOURCE = {
    "type": "object", "additionalProperties": False,
    "properties": {"id": ID, "reasons": {"type": "array", "items": REASON,
                                         "minItems": 1, "maxItems": 5}},
    "required": ["id", "reasons"],
}
CLAIM = {
    "type": "object", "additionalProperties": False,
    "properties": {"id": ID, "changed_source_ids": IDS},
    "required": ["id", "changed_source_ids"],
}
SCHEMA = {
    "type": "object", "additionalProperties": False,
    "properties": {
        "source_changes": {"type": "array", "items": SOURCE, "maxItems": 32},
        "affected_claims": {"type": "array", "items": CLAIM, "maxItems": 64},
        "review_edit_ids": dict(IDS, maxItems=64),
    },
    "required": ["source_changes", "affected_claims", "review_edit_ids"],
}
EXAMPLE = {
    "source_changes": [{"id": "fictional-policy", "reasons": ["SOURCE_BYTES_CHANGED"]}],
    "affected_claims": [
        {"id": "claim-routine", "changed_source_ids": ["fictional-policy"]},
        {"id": "claim-referral", "changed_source_ids": ["fictional-policy"]},
        {"id": "claim-edited", "changed_source_ids": []},
    ],
    "review_edit_ids": ["claim-routine"],
}


def _ids(values):
    if len(set(values)) != len(values):
        raise ValueError("Duplicate ID in projection")
    if any(not re.fullmatch(r"[A-Za-z][A-Za-z0-9._-]{0,79}", key) for key in values):
        raise ValueError("Invalid report ID")
    return set(values)


def analyse(data: dict) -> dict:
    sources = _ids([row["id"] for row in data["source_changes"]])
    claims = _ids([row["id"] for row in data["affected_claims"]])
    reviews = _ids(data["review_edit_ids"])
    groups = {key: [] for key in sources}
    standalone = []
    for row in data["affected_claims"]:
        links = _ids(row["changed_source_ids"])
        if links - sources:
            raise ValueError("Missing source change for an affected claim")
        if not links:
            standalone.append(row["id"])
        for key in links:
            groups[key].append(row["id"])

    queue = []
    for row in data["source_changes"]:
        key, reasons = row["id"], row["reasons"]
        if len(set(reasons)) != len(reasons):
            raise ValueError("Repeated source reason")
        if "SOURCE_NOT_OBSERVED" in reasons:
            action = "Investigate the missing snapshot before interpreting changes."
        elif "SOURCE_REMOVED" in reasons:
            action = "Inspect the base record and trace any replacement."
        else:
            action = "Compare the source and declared links across both revisions."
        queue.append({"id": key, "reasons": sorted(reasons), "claim_ids": sorted(groups[key]),
                      "next": action})
    queue.sort(key=lambda item: ("SOURCE_NOT_OBSERVED" not in item["reasons"],
                                 -len(item["claim_ids"]), item["id"]))
    return {
        "source_queue": queue, "claims_without_changed_source": sorted(standalone),
        "affected_with_review_edits": sorted(reviews & claims),
        "other_review_edits": sorted(reviews - claims),
        "scope": "Partial report projection only. Missing observations first, then greatest "
                 "claim count. Check the original report. No declaration clears a finding.",
    }
