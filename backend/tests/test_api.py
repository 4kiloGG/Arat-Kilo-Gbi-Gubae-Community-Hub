from pathlib import Path

from fastapi.testclient import TestClient

from app.bible_study.curriculum_import import load_curricula
from app.bible_study.router import get_bible_study_service
from app.bible_study.service import ReadingPlanData, ReadingPlanNotFound
from app.db.session import get_session
from app.main import create_app


class FakeBibleStudyService:
    def list_active_plans(self):
        return [ReadingPlanData(id="1", title="New Testament", testament="new", yearEc=2018)]

    def list_plan_items(self, plan_id):
        raise ReadingPlanNotFound


def test_health_endpoint_contract():
    client = TestClient(create_app())

    response = client.get("/api/v1/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok", "version": "1.0.0"}


def test_unexpected_errors_return_problem_details_without_internal_message():
    application = create_app()

    def explode():
        raise RuntimeError("database password must not be exposed")

    application.add_api_route("/api/v1/test-error", explode, methods=["GET"])
    client = TestClient(application, raise_server_exceptions=False)

    response = client.get("/api/v1/test-error")

    assert response.status_code == 500
    assert response.headers["content-type"].startswith("application/problem+json")
    assert response.json()["detail"] == "An unexpected error occurred."
    assert "database password" not in response.text


def test_generated_openapi_exposes_contract_operation_ids_and_path_parameter():
    client = TestClient(create_app())

    document = client.get("/api/v1/openapi.json").json()

    assert document["paths"]["/api/v1/reading-plans"]["get"]["operationId"] == "listReadingPlans"
    item_path = document["paths"]["/api/v1/reading-plans/{planId}/items"]["get"]
    assert item_path["operationId"] == "listReadingPlanItems"
    assert item_path["parameters"][0]["name"] == "planId"
    assert (
        document["paths"]["/api/v1/volunteer-opportunities"]["get"]["operationId"]
        == "listVolunteerOpportunities"
    )
    assert (
        document["paths"]["/api/v1/admin/dashboard"]["get"]["operationId"]
        == "getAdminDashboard"
    )
    assert (
        document["paths"]["/api/v1/admin/users/{userId}/permissions/{permissionKey}"]["put"][
            "operationId"
        ]
        == "grantUserAdminPermission"
    )


def test_reading_plan_endpoint_contract():
    application = create_app()
    application.dependency_overrides[get_bible_study_service] = lambda: FakeBibleStudyService()
    client = TestClient(application)

    response = client.get("/api/v1/reading-plans")

    assert response.status_code == 200
    assert response.json() == {
        "items": [{"id": "1", "title": "New Testament", "testament": "new", "yearEc": 2018}]
    }


def test_reading_items_endpoint_returns_not_found_for_unknown_plan():
    application = create_app()
    application.dependency_overrides[get_bible_study_service] = lambda: FakeBibleStudyService()
    client = TestClient(application)

    response = client.get("/api/v1/reading-plans/123/items")

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/problem+json")
    assert response.json()["status"] == 404


def test_imported_curricula_are_available_through_public_endpoints(session_factory):
    source_dir = Path(__file__).resolve().parents[2] / "docs" / "bible_study"
    with session_factory() as session:
        load_curricula(session, source_dir)

    def override_session():
        with session_factory() as session:
            yield session

    application = create_app()
    application.dependency_overrides[get_session] = override_session
    client = TestClient(application)

    plans = client.get("/api/v1/reading-plans").json()["items"]
    new_testament = next(plan for plan in plans if plan["testament"] == "new")
    schedule = client.get(f"/api/v1/reading-plans/{new_testament['id']}/items").json()["items"]

    assert len(plans) == 2
    assert len(schedule) == 235
    assert schedule[0]["passage"] == "ማቴዎስ 1 እና 2"
    assert schedule[5]["isRestDay"] is True
    assert schedule[5]["dayNumber"] is None
    luke_one = next(item for item in schedule if item["passage"] == "ሉቃስ 1")
    assert luke_one["date"] == "2026-12-25"
    assert luke_one["linkUrl"] == "https://www.bible.com/bible/3867/LUK.1"
    luke_two = next(item for item in schedule if item["linkUrl"] == "https://www.bible.com/bible/3867/LUK.2")
    assert luke_two["date"] == "2026-12-26"
    catch_up_day = next(item for item in schedule if item["isRestDay"] and item["scheduleNumber"] > luke_two["scheduleNumber"])
    assert catch_up_day["date"] == "2026-12-27"

    old_testament = next(plan for plan in plans if plan["testament"] == "old")
    old_schedule = client.get(f"/api/v1/reading-plans/{old_testament['id']}/items").json()["items"]
    numbers_one = next(item for item in old_schedule if item["passage"] == "ኦሪት ዘኍልቍ 1")
    assert numbers_one["date"] == "2026-12-24"
    assert numbers_one["linkUrl"] == "https://www.bible.com/bible/3867/NUM.1"
