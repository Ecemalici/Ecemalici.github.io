"""Train the two question models behind "Ask my two models".

Naive Bayes reads whole words. Logistic regression reads small groups of letters.
Both guess the topic of a question; the answers themselves are written in advance.

Run: python train.py      Updates ../data/models.json, which the browser loads.
"""
import json
import re
from pathlib import Path

import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.naive_bayes import MultinomialNB

from questions import TEST, TRAIN

OUT = Path(__file__).resolve().parent.parent / "data" / "models.json"
TOPICS = list(TRAIN)
STOP = set(
    "the a an is are was were to of in on for and or it this that be with at by do does "
    "did has have had can i me my we you your her she ecem s please what how".split()
)


# The text cleaning must match models.js exactly.
def clean(text):
    text = text.lower().replace("a/b", "ab").replace("e-", "e")
    text = re.sub(r"[^a-z0-9ğüşöçıâ ]", " ", text)
    return [w for w in text.split() if w not in STOP]


def words(text):
    """Words with common endings removed, plus pairs of neighbouring words."""
    w = [re.sub(r"(ing|ers|er|ed|es|s)$", "", x) if len(x) > 4 else x for x in clean(text)]
    return w + [f"{a}_{b}" for a, b in zip(w, w[1:])]


def pieces(text):
    """Every run of 3, 4 and 5 letters."""
    t = " " + " ".join(clean(text)) + " "
    return [t[i:i + n] for n in (3, 4, 5) for i in range(len(t) - n + 1)]


def flatten(groups):
    x = [q for topic in TOPICS for q in groups[topic]]
    y = np.array([TOPICS.index(topic) for topic in TOPICS for _ in groups[topic]])
    return x, y


def build_vocab(split, questions, min_count):
    seen = {}
    for q in questions:
        for token in set(split(q)):
            seen[token] = seen.get(token, 0) + 1
    return {t: i for i, t in enumerate(sorted(t for t, n in seen.items() if n >= min_count))}


def to_matrix(split, vocab, questions, scale=False):
    m = np.zeros((len(questions), len(vocab)))
    for row, q in enumerate(questions):
        for token in split(q):
            if token in vocab:
                m[row, vocab[token]] += 1
        if scale:
            m[row] = np.sqrt(m[row])
            m[row] /= max(np.linalg.norm(m[row]), 1e-9)
    return m


def fit(x, y):
    word_vocab, piece_vocab = build_vocab(words, x, 1), build_vocab(pieces, x, 2)
    nb = MultinomialNB(alpha=0.15, fit_prior=False).fit(to_matrix(words, word_vocab, x), y)
    lr = LogisticRegression(C=25, max_iter=3000).fit(to_matrix(pieces, piece_vocab, x, True), y)
    return nb, word_vocab, lr, piece_vocab


def hundredths(values):
    """Whole numbers keep the file small enough to load quickly."""
    return [int(round(v * 100)) for v in values]


def main():
    x, y = flatten(TRAIN)
    x_test, y_test = flatten(TEST)

    # 1. Score both models on questions they have never seen
    nb, wv, lr, pv = fit(x, y)
    nb_right = int((nb.predict(to_matrix(words, wv, x_test)) == y_test).sum())
    lr_right = int((lr.predict(to_matrix(pieces, pv, x_test, True)) == y_test).sum())
    print(f"Naive Bayes:         {nb_right} of {len(y_test)} right")
    print(f"Logistic regression: {lr_right} of {len(y_test)} right")

    # 2. Train the final models on every question
    x, y = x + x_test, np.concatenate([y, y_test])
    nb, wv, lr, pv = fit(x, y)
    nb_weights = nb.feature_log_prob_ - nb.feature_log_prob_.mean(0)

    data = json.loads(OUT.read_text(encoding="utf-8"))  # keeps the written answers
    data.update(
        labels=TOPICS, trained=len(x), tested=len(y_test), right=[nb_right, lr_right],
        nb={"v": list(wv), "w": hundredths(nb_weights.T.ravel())},
        lr={"v": list(pv), "w": hundredths(lr.coef_.T.ravel()), "b": hundredths(lr.intercept_)},
    )
    OUT.write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"Saved models trained on {len(x)} questions")


if __name__ == "__main__":
    main()
