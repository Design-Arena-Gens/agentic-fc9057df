"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

type Direction = "ArrowUp" | "ArrowDown" | "ArrowLeft" | "ArrowRight";

type Position = {
  x: number;
  y: number;
};

const BOARD_SIZE = 20;
const INITIAL_SPEED = 200;
const SPEED_STEP = 10;
const MIN_SPEED = 70;

const directionVectors: Record<Direction, Position> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 }
};

const initialSnake: Position[] = [
  { x: 8, y: 10 },
  { x: 7, y: 10 },
  { x: 6, y: 10 }
];

const positionKey = (pos: Position) => `${pos.x}:${pos.y}`;

const getRandomApple = (occupied: Set<string>): Position => {
  let apple: Position;
  do {
    apple = {
      x: Math.floor(Math.random() * BOARD_SIZE),
      y: Math.floor(Math.random() * BOARD_SIZE)
    };
  } while (occupied.has(positionKey(apple)));
  return apple;
};

export default function HomePage() {
  const [snake, setSnake] = useState<Position[]>(initialSnake);
  const [direction, setDirection] = useState<Direction>("ArrowRight");
  const [apple, setApple] = useState<Position>(() => {
    const occupied = new Set(initialSnake.map(positionKey));
    return getRandomApple(occupied);
  });
  const [isRunning, setIsRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [speed, setSpeed] = useState(INITIAL_SPEED);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const stored = window.localStorage.getItem("snake-high-score");
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!Number.isNaN(parsed)) {
        setHighScore(parsed);
      }
    }
  }, []);

  const resetGame = useCallback(() => {
    setSnake(initialSnake);
    setDirection("ArrowRight");
    setIsRunning(false);
    setIsGameOver(false);
    setSpeed(INITIAL_SPEED);
    setScore(0);
    const occupied = new Set(initialSnake.map(positionKey));
    setApple(getRandomApple(occupied));
  }, []);

  const startGame = useCallback(() => {
    setIsRunning(true);
    setIsGameOver(false);
  }, []);

  const pauseGame = useCallback(() => {
    setIsRunning(false);
  }, []);

  const handleGameOver = useCallback(() => {
    setIsRunning(false);
    setIsGameOver(true);
    setHighScore((prevHighScore) => {
      const nextHighScore = Math.max(prevHighScore, score);
      if (typeof window !== "undefined") {
        window.localStorage.setItem("snake-high-score", nextHighScore.toString());
      }
      return nextHighScore;
    });
  }, [score]);

  const handleDirectionChange = useCallback(
    (nextDirection: Direction) => {
      const currentVector = directionVectors[direction];
      const nextVector = directionVectors[nextDirection];
      if (currentVector.x + nextVector.x === 0 && currentVector.y + nextVector.y === 0) {
        return;
      }
      setDirection(nextDirection);
    },
    [direction]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const key = event.key as Direction | " ";
      if (key === " ") {
        event.preventDefault();
        if (isGameOver) {
          resetGame();
          startGame();
        } else if (isRunning) {
          pauseGame();
        } else {
          startGame();
        }
        return;
      }

      if (key in directionVectors) {
        event.preventDefault();
        handleDirectionChange(key as Direction);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleDirectionChange, isGameOver, isRunning, pauseGame, resetGame, startGame]);

  useEffect(() => {
    if (!isRunning || isGameOver) return;

    const tick = () => {
      setSnake((currentSnake) => {
        const currentDirection = direction;
        const vector = directionVectors[currentDirection];
        const head = currentSnake[0];
        const newHead = {
          x: head.x + vector.x,
          y: head.y + vector.y
        };

        if (
          newHead.x < 0 ||
          newHead.y < 0 ||
          newHead.x >= BOARD_SIZE ||
          newHead.y >= BOARD_SIZE
        ) {
          handleGameOver();
          return currentSnake;
        }

        const snakeBody = currentSnake.slice(0, -1);
        if (snakeBody.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          handleGameOver();
          return currentSnake;
        }

        const newSnake = [newHead, ...currentSnake];

        if (newHead.x === apple.x && newHead.y === apple.y) {
          const occupied = new Set(newSnake.map(positionKey));
          const nextApple = getRandomApple(occupied);
          setApple(nextApple);
          setScore((currentScore) => {
            const updatedScore = currentScore + 10;
            setHighScore((prevHighScore) => {
              const nextHighScore = Math.max(prevHighScore, updatedScore);
              if (typeof window !== "undefined") {
                window.localStorage.setItem(
                  "snake-high-score",
                  nextHighScore.toString()
                );
              }
              return nextHighScore;
            });
            return updatedScore;
          });
          setSpeed((currentSpeed) => Math.max(MIN_SPEED, currentSpeed - SPEED_STEP));
          return newSnake;
        }

        newSnake.pop();
        return newSnake;
      });
    };

    const interval = window.setInterval(tick, speed);

    return () => {
      window.clearInterval(interval);
    };
  }, [apple, direction, handleGameOver, isGameOver, isRunning, speed]);

  const snakeSet = useMemo(() => new Set(snake.map(positionKey)), [snake]);
  const headKey = positionKey(snake[0]);

  const actionLabel = isGameOver ? "Play Again" : isRunning ? "Pause" : "Start";

  const handlePrimaryAction = () => {
    if (isGameOver) {
      resetGame();
      startGame();
      return;
    }
    if (isRunning) {
      pauseGame();
    } else {
      startGame();
    }
  };

  return (
    <main className="page">
      <section className="game-card" aria-labelledby="game-title">
        <header className="header">
          <div>
            <h1 id="game-title">Snake</h1>
            <p className="subtitle">Use arrows or swipe controls to guide the snake.</p>
          </div>
          <div className="scoreboard" role="status" aria-live="polite">
            <div>
              <span className="label">Score</span>
              <span className="value">{score}</span>
            </div>
            <div>
              <span className="label">High</span>
              <span className="value">{highScore}</span>
            </div>
            <div>
              <span className="label">Speed</span>
              <span className="value">{(1000 / speed).toFixed(1)}x</span>
            </div>
          </div>
        </header>

        <div
          className={`board ${isGameOver ? "board--blur" : ""}`}
          role="grid"
          aria-label="Snake game board"
        >
          {Array.from({ length: BOARD_SIZE * BOARD_SIZE }).map((_, index) => {
            const x = index % BOARD_SIZE;
            const y = Math.floor(index / BOARD_SIZE);
            const key = `${x}:${y}`;
            const isSnake = snakeSet.has(key);
            const isHead = headKey === key;
            const isApple = apple.x === x && apple.y === y;

            return (
              <div
                key={key}
                role="gridcell"
                aria-label={
                  isHead
                    ? "Snake head"
                    : isSnake
                      ? "Snake"
                      : isApple
                        ? "Apple"
                        : undefined
                }
                className={`cell${isSnake ? " cell--snake" : ""}${
                  isHead ? " cell--head" : ""
                }${isApple ? " cell--apple" : ""}`}
              />
            );
          })}
        </div>

        <div className="controls">
          <button
            type="button"
            className="primary"
            onClick={handlePrimaryAction}
          >
            {actionLabel}
          </button>
          <button type="button" onClick={resetGame} className="secondary">
            Reset
          </button>
        </div>

        <div className="touch-controls" aria-hidden="false">
          <div className="touch-grid">
            <button
              type="button"
              className="touch-btn touch-btn--up"
              onClick={() => handleDirectionChange("ArrowUp")}
              aria-label="Move up"
            >
              ↑
            </button>
            <div className="touch-row">
              <button
                type="button"
                className="touch-btn"
                onClick={() => handleDirectionChange("ArrowLeft")}
                aria-label="Move left"
              >
                ←
              </button>
              <button
                type="button"
                className="touch-btn"
                onClick={() => handleDirectionChange("ArrowDown")}
                aria-label="Move down"
              >
                ↓
              </button>
              <button
                type="button"
                className="touch-btn"
                onClick={() => handleDirectionChange("ArrowRight")}
                aria-label="Move right"
              >
                →
              </button>
            </div>
          </div>
        </div>

        {isGameOver ? (
          <div className="overlay" role="alert">
            <h2>Game Over</h2>
            <p>Your score: {score}</p>
            <p>Press start to try again.</p>
          </div>
        ) : null}
      </section>

      <aside className="tips">
        <h2>How to play</h2>
        <ul>
          <li>Use your keyboard arrows or on-screen controls to steer.</li>
          <li>Collect glowing apples to grow and increase your score.</li>
          <li>The snake speeds up each time you eat an apple. Plan ahead!</li>
          <li>Avoid running into walls or your own tail.</li>
          <li>Tap spacebar or the button below to pause/resume.</li>
        </ul>
      </aside>
    </main>
  );
}
