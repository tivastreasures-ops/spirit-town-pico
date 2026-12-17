# Board tests: what is in this folder

Written by Claude from the recordings, because Kiro can see stills but not video. Times are from the original phone recording `20261201_215718.mp4` (2 min 5 s, kept by the Director, not in the repo).

## Real board readings (the numbers)
`2026-12-01-board-test*.json`: three Input Lab recordings. Each one follows: 0-3 s still, 3-6 left, 6-9 right, 9-12 toes, 12-15 heels. These are the data to tune against.

## The phone recording (the picture)
The Director sat on the board with the game on a pink laptop in front of her. A phone camera filmed from behind. Her cat (black) and a second cat (black and white) wander through. The reel has sound: the Director narrates while she plays, and her partner has agreed to his voice being included.

`board-test-best-sections.mp4` is the cut-down reel with her narration (three clips, about 40 s, from 0:20-0:42, 1:33-1:44 and 1:56-2:05 of the original).

| Still | Time | What is visible |
|---|---|---|
| board-test_01_t22s | 0:22 | Seated on the board, facing the laptop, game on screen. About to start leaning. |
| board-test_02_t26s | 0:26 | Leaning to one side; black cat lying behind the laptop. |
| board-test_03_t30s | 0:30 | Mid-lean; cat still behind the laptop; tunnel scene on screen. |
| board-test_04_t34s | 0:34 | Leaning the other way. Cat beside the laptop. |
| board-test_05_t38s | 0:38 | Upright again; the black and white cat is on the bed. |
| board-test_06_t95s | 1:35 | Camera closer and higher. Board, back and laptop all in frame. |
| board-test_07_t100s | 1:40 | Weight shifting to one side; black cat beside the laptop. |
| board-test_08_t118s | 1:58 | Arms raised in celebration. |
| board-test_09_t122s | 2:02 | Hands together over her head. |
| board-test_10_t23s | 0:23 | "Wrong way" moment, hands at head, shifting on the board. |
| board-test_11_t23-5s | 0:23.5 | Re-seating. |
| board-test_12_t24s | 0:24 | Settled again. |
| board-test_13_t53s | 0:53 | Left-lean difficulty moment. |
| board-test_14_t54s | 0:54 | Same. |
| board-test_15_t55s | 0:55 | Same. |

## What Claude could not tell from the video
The laptop is small in frame. It cannot be told from the stills whether each lean changed lane, or whether a lane change happened without a lean. If you want the stills that matter for tuning, the Director should note timestamps for: leaned but no lane change, or lane change when she did not lean. Add them below.

### Director's notes on misses
Two misses, from the Director's own notes (she is not giving exact timestamps; times are approximate). The words are hers, not read from the video.

| Still | Time | What she reported | What the still shows |
|---|---|---|---|
| board-test_10 / 11 / 12 | about 0:23-0:24 | She says "wrong way" and struggles with the board, so she re-seats. | Hands at her head and shoulders, shifting on the board. Black cat stands at the laptop. In the third still she is sitting still again. |
| board-test_13 / 14 / 15 | about 0:53-0:55 | She says she does not know why she has such a hard time going to her **left**. | Camera has moved. She sits slightly turned, on the board. Cats on the shelf and behind the laptop. The video does not show whether the lean moved the lane. |

Takeaways for tuning, from what she said: leaning to her left is harder than to her right, and at about 0:23 the board behaved as if leaned the wrong way until she changed her seating position. Compare the left and right thresholds and the calibration centre in the JSON files.
