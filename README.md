# wordfreq-top10-0038q9

[![make.fun · u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/shincanx/wordfreq-top10-0038q9/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/leaderboard)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/shincanx/wordfreq-top10-0038q9/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Fastest top-10 word frequency in Node for the make.fun bounty
[Fastest Top-10 Word Frequency Sprint in Node](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636).

Words of at most 11 letters pack exactly into one float64 as a base-27
number, so counting needs no per-word strings: the input is scanned two
bytes at a time through a 65536-entry pair table, the packed codes are
collected, then counted in an open-addressing table whose key and count
sit side by side in one `Float64Array`. Longer words fall back to a
string `Map`, and only the top-10 candidates are ever decoded.

## Run it

```sh
node main.ts
```

Reads the only file in `/input` (`<id>.in`, lowercase words separated by
whitespace) and writes the ten most frequent words to `/output/<id>.out`
as `<word> <count>`, sorted by count descending, then word ascending.
`MAKEFUN_INPUT_DIR` / `MAKEFUN_OUTPUT_DIR` override the directories.
Standard library only.
