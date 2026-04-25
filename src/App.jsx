import { useState, useEffect, useCallback, useRef } from 'react'

const GRID_SIZE = 20
const CELL_SIZE = 20

const FOOD_TYPES = {
  normal: { color: '#ef4444', name: '红', points: 10, effect: 'none' },
  ice: { color: '#3b82f6', name: '冰', points: 5, effect: 'slow' },
  lightning: { color: '#fbbf24', name: '闪', points: 15, effect: 'fast' },
  ghost: { color: '#a855f7', name: '鬼', points: 20, effect: 'ghost' },
}

const LEVELS = [
  { id: 1, name: '经典模式', obstacles: [], description: '经典贪吃蛇玩法' },
  { id: 2, name: '障碍模式', obstacles: 'random', description: '随机障碍物' },
  { id: 3, name: '挑战模式', obstacles: 'more', description: '更多障碍物' },
  { id: 4, name: '迷宫模式', obstacles: 'maze', description: '迷宫通道' },
]

const ACHIEVEMENTS = [
  { id: 'first_food', name: '初尝美味', description: '吃到第一个食物', icon: '🍎' },
  { id: 'ten_foods', name: '小试牛刀', description: '吃到10个食物', icon: '🍏' },
  { id: 'fifty_foods', name: '贪吃蛇', description: '吃到50个食物', icon: '🐍' },
  { id: 'speed_demon', name: '速度 demon', description: '触发加速效果', icon: '⚡' },
  { id: 'ice_walker', name: '冰上行走', description: '触发冰冻效果', icon: '❄️' },
  { id: 'ghost_rider', name: '幽灵附体', description: '触发穿墙效果', icon: '👻' },
  { id: 'score_100', name: '百分达人', description: '达到100分', icon: '💯' },
  { id: 'score_500', name: '高分玩家', description: '达到500分', icon: '🏆' },
]

const DIRECTIONS = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
}

const generateObstacles = (type, snake) => {
  const obstacles = []
  const count = type === 'random' ? 15 : type === 'more' ? 30 : 0
  
  if (type === 'maze') {
    for (let i = 0; i < GRID_SIZE; i++) {
      if (i % 4 === 0 && i > 0 && i < GRID_SIZE - 1) {
        for (let j = 2; j < GRID_SIZE - 2; j++) {
          obstacles.push({ x: i, y: j })
        }
      }
    }
  } else {
    for (let i = 0; i < count; i++) {
      let pos
      let attempts = 0
      do {
        pos = {
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE),
        }
        attempts++
      } while (
        attempts < 50 &&
        (snake.some(s => s.x === pos.x && s.y === pos.y) ||
          (pos.x > 7 && pos.x < 13 && pos.y > 7 && pos.y < 13))
      )
      obstacles.push(pos)
    }
  }
  return obstacles
}

const getRandomFoodType = () => {
  const rand = Math.random()
  if (rand < 0.5) return 'normal'
  if (rand < 0.7) return 'ice'
  if (rand < 0.9) return 'lightning'
  return 'ghost'
}

const getRandomFoodPosition = (snake, obstacles) => {
  let position
  let attempts = 0
  do {
    position = {
      x: Math.floor(Math.random() * GRID_SIZE),
      y: Math.floor(Math.random() * GRID_SIZE),
    }
    attempts++
  } while (
    attempts < 100 &&
    (snake.some(s => s.x === position.x && s.y === position.y) ||
      obstacles.some(o => o.x === position.x && o.y === position.y))
  )
  return position
}

export default function App() {
  const [snake, setSnake] = useState([
    { x: 10, y: 10 },
    { x: 10, y: 11 },
    { x: 10, y: 12 },
  ])
  const [direction, setDirection] = useState(DIRECTIONS.ArrowUp)
  const [food, setFood] = useState({ x: 5, y: 5, type: 'normal' })
  const [obstacles, setObstacles] = useState([])
  const [score, setScore] = useState(0)
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('snakeHighScore') || '0')
  })
  const [gameOver, setGameOver] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [currentLevel, setCurrentLevel] = useState(0)
  const [showLevelSelect, setShowLevelSelect] = useState(true)
  const [showAchievements, setShowAchievements] = useState(false)
  const [achievements, setAchievements] = useState(() => {
    return JSON.parse(localStorage.getItem('snakeAchievements') || '[]')
  })
  const [foodsEaten, setFoodsEaten] = useState(0)
  const [speedEffect, setSpeedEffect] = useState(null)
  const [ghostMode, setGhostMode] = useState(false)
  const [particleEffect, setParticleEffect] = useState(null)
  
  const directionRef = useRef(DIRECTIONS.ArrowUp)
  const gameLoopRef = useRef(null)
  const speedRef = useRef(150)
  const ghostUsedRef = useRef(false)

  const checkAndUnlockAchievement = useCallback((achievementId) => {
    if (!achievements.includes(achievementId)) {
      setAchievements(prev => {
        const newAchievements = [...prev, achievementId]
        localStorage.setItem('snakeAchievements', JSON.stringify(newAchievements))
        return newAchievements
      })
    }
  }, [achievements])

  const resetGame = useCallback(() => {
    const initialSnake = [
      { x: 10, y: 10 },
      { x: 10, y: 11 },
      { x: 10, y: 12 },
    ]
    const newObstacles = LEVELS[currentLevel].obstacles === 'random' 
      ? generateObstacles('random', initialSnake)
      : LEVELS[currentLevel].obstacles === 'more'
      ? generateObstacles('more', initialSnake)
      : LEVELS[currentLevel].obstacles === 'maze'
      ? generateObstacles('maze', initialSnake)
      : []
    
    setSnake(initialSnake)
    setDirection(DIRECTIONS.ArrowUp)
    directionRef.current = DIRECTIONS.ArrowUp
    setObstacles(newObstacles)
    setFood({
      ...getRandomFoodPosition(initialSnake, newObstacles),
      type: 'normal'
    })
    setScore(0)
    setGameOver(false)
    setIsPaused(false)
    setFoodsEaten(0)
    setSpeedEffect(null)
    setGhostMode(false)
    ghostUsedRef.current = false
    speedRef.current = 150
  }, [currentLevel])

  const checkCollision = useCallback((head, snakeBody) => {
    if (head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE) {
      if (!ghostMode) return true
    }
    for (let i = 0; i < snakeBody.length - 1; i++) {
      if (head.x === snakeBody[i].x && head.y === snakeBody[i].y) {
        return true
      }
    }
    if (!obstacles.some(o => o.x === head.x && o.y === head.y)) {
      return false
    }
    return !ghostMode
  }, [ghostMode, obstacles])

  const handleFoodEffect = useCallback((foodType) => {
    const type = FOOD_TYPES[foodType]
    
    if (type.effect === 'slow') {
      setSpeedEffect('slow')
      speedRef.current = 250
      checkAndUnlockAchievement('ice_walker')
      setTimeout(() => {
        setSpeedEffect(null)
        speedRef.current = 150
      }, 3000)
    } else if (type.effect === 'fast') {
      setSpeedEffect('fast')
      speedRef.current = 80
      checkAndUnlockAchievement('speed_demon')
      setTimeout(() => {
        setSpeedEffect(null)
        speedRef.current = 150
      }, 3000)
    } else if (type.effect === 'ghost') {
      if (!ghostUsedRef.current) {
        setGhostMode(true)
        ghostUsedRef.current = true
        checkAndUnlockAchievement('ghost_rider')
        setTimeout(() => {
          setGhostMode(false)
        }, 5000)
      }
    }
  }, [checkAndUnlockAchievement])

  const gameLoop = useCallback(() => {
    if (gameOver || isPaused) return

    setSnake(prevSnake => {
      const newSnake = [...prevSnake]
      const head = newSnake[0]
      let newHead = {
        x: head.x + directionRef.current.x,
        y: head.y + directionRef.current.y,
      }

      if (newHead.x < 0) newHead.x = ghostMode ? GRID_SIZE - 1 : -1
      if (newHead.x >= GRID_SIZE) newHead.x = ghostMode ? 0 : GRID_SIZE
      if (newHead.y < 0) newHead.y = ghostMode ? GRID_SIZE - 1 : -1
      if (newHead.y >= GRID_SIZE) newHead.y = ghostMode ? 0 : GRID_SIZE

      if (checkCollision(newHead, newSnake)) {
        setGameOver(true)
        if (score > highScore) {
          setHighScore(score)
          localStorage.setItem('snakeHighScore', score.toString())
        }
        return prevSnake
      }

      newSnake.unshift(newHead)

      if (newHead.x === food.x && newHead.y === food.y) {
        const newFoodsEaten = foodsEaten + 1
        setFoodsEaten(newFoodsEaten)
        setScore(s => {
          const newScore = s + FOOD_TYPES[food.type].points
          if (newScore >= 100) checkAndUnlockAchievement('score_100')
          if (newScore >= 500) checkAndUnlockAchievement('score_500')
          return newScore
        })
        
        if (newFoodsEaten === 1) checkAndUnlockAchievement('first_food')
        if (newFoodsEaten === 10) checkAndUnlockAchievement('ten_foods')
        if (newFoodsEaten === 50) checkAndUnlockAchievement('fifty_foods')
        
        handleFoodEffect(food.type)
        
        setParticleEffect({ x: food.x, y: food.y, color: FOOD_TYPES[food.type].color })
        setTimeout(() => setParticleEffect(null), 500)
        
        setFood({
          ...getRandomFoodPosition(newSnake, obstacles),
          type: getRandomFoodType()
        })
      } else {
        newSnake.pop()
      }

      return newSnake
    })
  }, [food, gameOver, isPaused, score, highScore, foodsEaten, checkCollision, obstacles, ghostMode, checkAndUnlockAchievement, handleFoodEffect])

  useEffect(() => {
    if (gameOver || isPaused || showLevelSelect) return
    
    if (gameLoopRef.current) {
      clearInterval(gameLoopRef.current)
    }
    gameLoopRef.current = setInterval(gameLoop, speedRef.current)
    
    return () => {
      if (gameLoopRef.current) {
        clearInterval(gameLoopRef.current)
      }
    }
  }, [gameLoop, gameOver, isPaused, showLevelSelect])

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (showLevelSelect || showAchievements) return
      
      if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault()
        setIsPaused(prev => !prev)
        return
      }

      if (gameOver) {
        if (e.key === 'Enter') {
          resetGame()
        }
        return
      }

      const newDirection = DIRECTIONS[e.key]
      if (newDirection) {
        const currentDir = directionRef.current
        if (
          (newDirection.x !== 0 && newDirection.x !== -currentDir.x) ||
          (newDirection.y !== 0 && newDirection.y !== -currentDir.y)
        ) {
          directionRef.current = newDirection
          setDirection(newDirection)
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [gameOver, resetGame, showLevelSelect, showAchievements])

  const startGame = (levelIndex) => {
    setCurrentLevel(levelIndex)
    setShowLevelSelect(false)
  }

  const getSnakeColor = (index, total) => {
    const hue = 120 + (index / total) * 60
    return `hsl(${hue}, 70%, 50%)`
  }

  return (
    <div style={styles.container}>
      <h1 style={styles.title}>🐍 贪吃蛇</h1>
      
      <div style={styles.scoreBoard}>
        <span style={styles.scoreItem}>分数: {score}</span>
        <span style={styles.scoreItem}>最高分: {highScore}</span>
        <span style={styles.scoreItem}>关卡: {LEVELS[currentLevel]?.name}</span>
      </div>

      <div style={styles.statusBar}>
        {speedEffect === 'slow' && <span style={styles.effectBadge}>❄️ 减速</span>}
        {speedEffect === 'fast' && <span style={styles.effectBadgeFast}>⚡ 加速</span>}
        {ghostMode && <span style={styles.effectBadgeGhost}>👻 穿墙</span>}
      </div>

      <div style={styles.gameArea}>
        <div style={styles.grid}>
          {Array.from({ length: GRID_SIZE }).map((_, row) => (
            <div key={row} style={styles.row}>
              {Array.from({ length: GRID_SIZE }).map((_, col) => {
                const snakeIndex = snake.findIndex(s => s.x === col && s.y === row)
                const isSnake = snakeIndex !== -1
                const isHead = snake[0].x === col && snake[0].y === row
                const isFood = food.x === col && food.y === row
                const isObstacle = obstacles.some(o => o.x === col && o.y === row)
                const isParticle = particleEffect && particleEffect.x === col && particleEffect.y === row
                
                return (
                  <div
                    key={`${row}-${col}`}
                    style={{
                      ...styles.cell,
                      ...(isObstacle ? styles.obstacle : {}),
                      ...(isSnake ? { 
                        backgroundColor: isHead ? '#22c55e' : getSnakeColor(snakeIndex, snake.length),
                        boxShadow: isHead ? '0 0 10px #22c55e' : 'none',
                        transform: isHead ? 'scale(1.1)' : 'scale(1)',
                        transition: 'all 0.1s ease',
                      } : {}),
                      ...(isFood ? { 
                        backgroundColor: FOOD_TYPES[food.type].color,
                        borderRadius: '50%',
                        boxShadow: `0 0 15px ${FOOD_TYPES[food.type].color}`,
                        animation: 'pulse 0.5s ease-in-out infinite',
                      } : {}),
                      ...(isParticle ? {
                        backgroundColor: particleEffect.color,
                        boxShadow: `0 0 20px ${particleEffect.color}`,
                        transform: 'scale(1.5)',
                        opacity: 0.5,
                      } : {}),
                    }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        
        {gameOver && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <h2 style={styles.gameOverText}>游戏结束</h2>
              <p style={styles.finalScore}>最终得分: {score}</p>
              <p style={styles.foodsEaten}>吃掉食物: {foodsEaten} 个</p>
              <button style={styles.button} onClick={resetGame}>
                重新开始
              </button>
              <button style={styles.buttonSecondary} onClick={() => setShowLevelSelect(true)}>
                选择关卡
              </button>
              <p style={styles.hint}>按 Enter 键也可以重新开始</p>
            </div>
          </div>
        )}
        
        {isPaused && !gameOver && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <div style={styles.pauseText}>暂停</div>
              <p style={styles.hint}>按空格键继续</p>
              <button style={styles.button} onClick={() => setIsPaused(false)}>
                继续游戏
              </button>
            </div>
          </div>
        )}
        
        {showLevelSelect && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <h2 style={styles.levelTitle}>选择关卡</h2>
              {LEVELS.map((level, index) => (
                <button
                  key={level.id}
                  style={currentLevel === index ? styles.levelButtonActive : styles.levelButton}
                  onClick={() => startGame(index)}
                >
                  <div style={styles.levelName}>{level.name}</div>
                  <div style={styles.levelDesc}>{level.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}
        
        {showAchievements && (
          <div style={styles.overlay}>
            <div style={styles.modal}>
              <h2 style={styles.levelTitle}>🏆 成就</h2>
              <div style={styles.achievementsList}>
                {ACHIEVEMENTS.map(achievement => {
                  const unlocked = achievements.includes(achievement.id)
                  return (
                    <div
                      key={achievement.id}
                      style={unlocked ? styles.achievementUnlocked : styles.achievementLocked}
                    >
                      <span style={styles.achievementIcon}>{achievement.icon}</span>
                      <div>
                        <div style={styles.achievementName}>{achievement.name}</div>
                        <div style={styles.achievementDesc}>{achievement.description}</div>
                      </div>
                    </div>
                  )
                })}
              </div>
              <button style={styles.button} onClick={() => setShowAchievements(false)}>
                关闭
              </button>
            </div>
          </div>
        )}
      </div>

      <div style={styles.controls}>
        <button 
          style={styles.achievementButton}
          onClick={() => setShowAchievements(true)}
        >
          🏆 成就 ({achievements.length}/{ACHIEVEMENTS.length})
        </button>
        <button 
          style={styles.achievementButton}
          onClick={() => setShowLevelSelect(true)}
        >
          🎮 换关卡
        </button>
      </div>
      
      <div style={styles.controls}>
        <p style={styles.hintText}>使用方向键控制移动 | 空格暂停 | 红色普通 蓝色减速 黄色加速 紫色穿墙</p>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.2); }
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }
      `}</style>
    </div>
  )
}

const styles = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: '100vh',
    backgroundColor: '#0f0f23',
    color: 'white',
    fontFamily: '"Segoe UI", Arial, sans-serif',
    padding: '20px',
  },
  title: {
    marginBottom: '20px',
    fontSize: '42px',
    color: '#61dafb',
    textShadow: '0 0 20px rgba(97, 218, 251, 0.5)',
  },
  scoreBoard: {
    display: 'flex',
    gap: '30px',
    marginBottom: '15px',
    fontSize: '18px',
  },
  scoreItem: {
    backgroundColor: '#1e1e3f',
    padding: '8px 16px',
    borderRadius: '20px',
    border: '1px solid #3d3d6b',
  },
  statusBar: {
    display: 'flex',
    gap: '10px',
    marginBottom: '15px',
    height: '30px',
  },
  effectBadge: {
    backgroundColor: '#3b82f6',
    padding: '5px 15px',
    borderRadius: '15px',
    fontSize: '14px',
    animation: 'pulse 0.5s ease-in-out infinite',
  },
  effectBadgeFast: {
    backgroundColor: '#fbbf24',
    padding: '5px 15px',
    borderRadius: '15px',
    fontSize: '14px',
    animation: 'pulse 0.3s ease-in-out infinite',
  },
  effectBadgeGhost: {
    backgroundColor: '#a855f7',
    padding: '5px 15px',
    borderRadius: '15px',
    fontSize: '14px',
  },
  gameArea: {
    position: 'relative',
    border: '4px solid #61dafb',
    borderRadius: '12px',
    overflow: 'hidden',
    boxShadow: '0 0 30px rgba(97, 218, 251, 0.3)',
  },
  grid: {
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: '#0a0a1a',
  },
  row: {
    display: 'flex',
  },
  cell: {
    width: `${CELL_SIZE}px`,
    height: `${CELL_SIZE}px`,
    backgroundColor: '#151530',
    border: '1px solid #1e1e3f',
    transition: 'all 0.1s ease',
  },
  obstacle: {
    backgroundColor: '#4a4a6a',
    border: '1px solid #6a6a8a',
    boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)',
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    animation: 'fadeIn 0.3s ease',
  },
  modal: {
    textAlign: 'center',
    padding: '30px',
    backgroundColor: '#1e1e3f',
    borderRadius: '16px',
    border: '2px solid #61dafb',
    maxWidth: '350px',
    width: '90%',
  },
  gameOverText: {
    fontSize: '32px',
    color: '#ef4444',
    marginBottom: '20px',
  },
  finalScore: {
    fontSize: '24px',
    marginBottom: '10px',
    color: '#fbbf24',
  },
  foodsEaten: {
    fontSize: '16px',
    marginBottom: '20px',
    color: '#9ca3af',
  },
  pauseText: {
    fontSize: '48px',
    color: '#fbbf24',
    fontWeight: 'bold',
    marginBottom: '10px',
  },
  button: {
    padding: '12px 32px',
    fontSize: '16px',
    backgroundColor: '#61dafb',
    color: '#0f0f23',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    margin: '5px',
    transition: 'all 0.2s ease',
  },
  buttonSecondary: {
    padding: '12px 32px',
    fontSize: '16px',
    backgroundColor: 'transparent',
    color: '#61dafb',
    border: '2px solid #61dafb',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    margin: '5px',
    transition: 'all 0.2s ease',
  },
  hint: {
    fontSize: '14px',
    color: '#9ca3af',
    marginTop: '16px',
  },
  levelTitle: {
    fontSize: '28px',
    color: '#61dafb',
    marginBottom: '20px',
  },
  levelButton: {
    display: 'block',
    width: '100%',
    padding: '15px',
    marginBottom: '10px',
    backgroundColor: '#2a2a4a',
    color: 'white',
    border: '2px solid #3d3d6b',
    borderRadius: '10px',
    cursor: 'pointer',
    textAlign: 'left',
    transition: 'all 0.2s ease',
  },
  levelButtonActive: {
    display: 'block',
    width: '100%',
    padding: '15px',
    marginBottom: '10px',
    backgroundColor: '#3d5a80',
    color: 'white',
    border: '2px solid #61dafb',
    borderRadius: '10px',
    cursor: 'pointer',
    textAlign: 'left',
  },
  levelName: {
    fontSize: '18px',
    fontWeight: 'bold',
    marginBottom: '5px',
  },
  levelDesc: {
    fontSize: '12px',
    color: '#9ca3af',
  },
  achievementsList: {
    maxHeight: '300px',
    overflowY: 'auto',
    marginBottom: '20px',
  },
  achievementUnlocked: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    padding: '12px',
    marginBottom: '8px',
    backgroundColor: '#2a4a3a',
    borderRadius: '8px',
    border: '1px solid #4ade80',
  },
  achievementLocked: {
    display: 'flex',
    alignItems: 'center',
    gap: '15px',
    padding: '12px',
    marginBottom: '8px',
    backgroundColor: '#2a2a3a',
    borderRadius: '8px',
    border: '1px solid #4a4a5a',
    opacity: 0.5,
  },
  achievementIcon: {
    fontSize: '28px',
  },
  achievementName: {
    fontSize: '16px',
    fontWeight: 'bold',
  },
  achievementDesc: {
    fontSize: '12px',
    color: '#9ca3af',
  },
  controls: {
    marginTop: '20px',
    display: 'flex',
    gap: '15px',
  },
  achievementButton: {
    padding: '10px 20px',
    fontSize: '14px',
    backgroundColor: '#1e1e3f',
    color: '#fbbf24',
    border: '2px solid #fbbf24',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: 'bold',
    transition: 'all 0.2s ease',
  },
  hintText: {
    fontSize: '12px',
    color: '#6b7280',
    textAlign: 'center',
  },
}
