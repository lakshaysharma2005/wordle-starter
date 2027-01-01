import pytest
from fastapi.testclient import TestClient
from sqlmodel import Session

import database
from database import Game, create_tables, make_engine
from main import app


@pytest.fixture
def engine(tmp_path):
    """A temporary database for one test."""
    engine = make_engine(tmp_path / "test.db")
    create_tables(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def session(engine):
    with Session(engine) as session:
        yield session


@pytest.fixture
def client(engine, monkeypatch):
    """A test client that uses the temporary database."""
    monkeypatch.setattr(database, "engine", engine)
    return TestClient(app)


@pytest.fixture
def make_game(session):
    """Save a game with a known answer and return its ID."""

    def make(answer="crane", **fields):
        game = Game(answer=answer, word_length=len(answer), **fields)
        session.add(game)
        session.commit()
        return game.id

    return make
