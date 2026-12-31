import AnswerReveal from './AnswerReveal.jsx'
import Board from './Board.jsx'

/** A won or lost game. `justFinished` plays its ending: a hop if won, or the answer's shuffle. */
function FinishedGame({ game, justFinished }) {
  const won = game.status === 'won'

  return (
    <main className="panel game">
      <h1 className="result-title">{won ? 'you won' : 'you lost'}</h1>
      {won ? (
        <p className="result-detail" role="status">
          You got <strong className="answer">{game.answer}</strong> in {game.guesses.length} of{' '}
          {game.max_guesses} guesses.
        </p>
      ) : (
        <>
          <p className="visually-hidden" role="status">
            The word was {game.answer}.
          </p>
          <AnswerReveal game={game} animated={justFinished} />
        </>
      )}
      <Board game={game} justWon={won && justFinished} />
      <a className="button button-primary home-button" href="#/">
        Home
      </a>
    </main>
  )
}

export default FinishedGame
