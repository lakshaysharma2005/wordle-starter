const RANK = { gray: 0, yellow: 1, green: 2 }

/** The best color each guessed letter has earned so far, such as { r: 'green' }. */
export function getKeyColors(guesses) {
  const colors = {}
  for (const { word, result } of guesses) {
    result.forEach((color, i) => {
      const letter = word[i]
      if (!(letter in colors) || RANK[color] > RANK[colors[letter]]) colors[letter] = color
    })
  }
  return colors
}
