# How the two question models are trained

```
pip install -r requirements.txt
python train.py
```

This rebuilds `../data/models.json`, the file the website loads.

| Model | Reads | Right on 52 unseen questions |
|---|---|---|
| Naive Bayes | words and word pairs | 46 |
| Logistic regression | groups of 3 to 5 letters | 47 |

The models only pick a topic. The answer for each topic is written in advance, so the site can't make things up.

## Limits

- The questions were written for this site, not collected from visitors. Real questions will be messier, so expect lower accuracy.
- With 52 test questions, one question is about 2 percentage points. The gap between the two models means nothing.
- An earlier round of testing led to more training questions. The 52 questions here were written after that, and scored once.
- The final models are trained on all 481 questions, including the 52, so the scores describe the version before that last step.

Built with Claude as a coding partner.
