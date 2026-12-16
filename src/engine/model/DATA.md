# What the small model learned from

Train it again with `node src/engine/model/train.mjs`. Add `--check` to see the 5-part cross-check.
The script downloads sources 2 and 3 and stops if a file is not the exact one we checked. Only the finished weights (22 KB) are in this repo, not those messages.

| # | Source | Used for training | Licence |
|---|---|---|---|
| 1 | `templates.json`: 198 scam and 187 genuine sentences **written by an AI assistant** for this project, 6 filled-in copies of each | 2,310 | Ours |
| 2 | Indian SMS: [scam-ham-india](https://huggingface.co/datasets/carnageiron/scam-ham-india) by carnageiron, a copy of anmolshrivastav/scam-ham-india. Scam / advert / personal labels by [AradhayVij/ScamShield](https://github.com/AradhayVij/ScamShield). Only its "tune" half. | 1,483 (122 scams) | Apache-2.0 |
| 3 | [SMS Spam Collection](https://archive.ics.uci.edu/dataset/228/), Almeida and Hidalgo, 2011, DOI 10.24432/C5CC84. Genuine texts only, picked at random. | 1,500 | CC BY 4.0 |

Changes we made: kept only the rows named above, cleaned the text, and turned digits into 0.

## Used for tuning or testing only, never for training

| Set | Use | Licence |
|---|---|---|
| Public set of modern scams, 139 messages | Tuning | MIT |
| Public set of Indian messages, 112 messages | Tuning | None stated, so not copied or trained on |
| Indian SMS (source 2), its "test" part | Final test | Apache-2.0 |
| Public challenge set of scam messages | Final test | None stated, so not copied or trained on |
| Public set of Hindi and Hinglish messages | Final test | None stated, so not copied or trained on |
| `reworded_test.json`, 80 messages **written by an AI assistant** | Reworded test | Ours |

## Limits

- Most scam messages in source 2 are written samples, not texts real victims received.
- It has very little real Hindi or Hinglish. Those come mostly from our own sentences.
