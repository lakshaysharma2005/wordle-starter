import pytest
from sqlalchemy import inspect
from sqlmodel import Session

from database import Game, GuessCollisionError, create_tables, make_engine, save_guess


def test_missing_tables_are_created(tmp_path):
    engine = make_engine(tmp_path / "new.db")
    assert inspect(engine).get_table_names() == []
    create_tables(engine)
    assert set(inspect(engine).get_table_names()) == {"games", "guesses"}


def test_creating_tables_again_keeps_existing_data(engine, make_game):
    game_id = make_game("crane")

    create_tables(engine)

    with Session(engine) as other_session:
        assert other_session.get(Game, game_id).answer == "crane"


def test_the_same_turn_cannot_be_saved_twice(engine, session, make_game):
    game = session.get(Game, make_game("crane"))

    with Session(engine) as other_session:
        # Both sessions load the game before either saves a guess.
        same_game = other_session.get(Game, game.id)
        save_guess(session, game, 1, "slate", "in_progress")
        with pytest.raises(GuessCollisionError):
            save_guess(other_session, same_game, 1, "crane", "won")

    session.refresh(game)
    assert [guess.word for guess in game.guesses] == ["slate"]
    assert game.status == "in_progress"
