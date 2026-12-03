# Scan model eval

Put each labelled home in its own folder under `eval/cases/`:

```
eval/cases/flat-berlin-2zkb/
  01.jpg 02.jpg …        # frames as the app uploads them (≤1024 px JPEG)
  truth.json             # { "itemCount": 41, "volumeM3": 18.4 }
```

Take the truth from a real moving-company inventory or a careful manual count.

Dry run (prints how many paid calls it would make):

    npm run eval -- --models claude-opus-5-5,claude-haiku-5-5

Real run (spends money):

    ANTHROPIC_API_KEY=… npm run eval -- --models claude-opus-5-5,claude-haiku-5-5 --yes

Output per model: item-count MAE, mean volume error, cost per scan and median latency. Choose `SCAN_MODEL` from this table.
