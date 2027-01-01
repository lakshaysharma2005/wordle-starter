/**
 * What the player knew about each letter of a lost game's answer.
 *
 * `color` is green if they had it in place, yellow if they only knew it was in the word, and
 * gray if they never found it. `from` is the guess tile that showed it: { row, column }.
 */
export function getAnswerLetters({ answer, guesses }) {
  const letters = [...answer].map((letter) => ({ letter, color: 'gray', from: null }))

  guesses.forEach(({ result }, row) => {
    result.forEach((color, column) => {
      if (color === 'green') Object.assign(letters[column], { color, from: { row, column } })
    })
  })

  for (const letter of new Set(answer)) {
    // One guess can show a repeated letter several times, so use the one that showed the most.
    let best = { count: 0, yellows: [] }
    guesses.forEach(({ word, result }, row) => {
      const found = result.flatMap((color, column) =>
        word[column] === letter && color !== 'gray' ? [{ color, from: { row, column } }] : [],
      )
      if (found.length > best.count) {
        best = { count: found.length, yellows: found.filter(({ color }) => color === 'yellow') }
      }
    })

    const same = letters.filter((item) => item.letter === letter)
    const missing = same.filter(({ color }) => color === 'gray')
    const yellowCount = Math.max(0, best.count - (same.length - missing.length))
    missing.slice(0, yellowCount).forEach((item, i) => Object.assign(item, best.yellows[i]))
  }

  return letters
}
