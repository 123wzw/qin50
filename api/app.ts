import express, {
  type Request,
  type Response,
  type NextFunction,
} from 'express'
import cors from 'cors'
import path from 'path'
import dotenv from 'dotenv'
import { fileURLToPath } from 'url'
import { roomService } from './services/roomService.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

dotenv.config()

const app: express.Application = express()

app.use(cors())
app.use(express.json({ limit: '10mb' }))
app.use(express.urlencoded({ extended: true, limit: '10mb' }))

app.get('/api/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'ok',
  })
})

app.get('/api/rooms', (req: Request, res: Response) => {
  const rooms = roomService.getAllRooms().map((room) => ({
    id: room.id,
    name: room.name,
    participantCount: [...room.participants.values()].filter((p) => p.isOnline).length,
    isRecording: room.isRecording,
    createdAt: room.createdAt,
  }))

  res.json({
    success: true,
    rooms,
  })
})

app.get('/api/rooms/:roomId', (req: Request, res: Response) => {
  const room = roomService.getRoom(req.params.roomId)

  if (!room) {
    res.status(404).json({
      success: false,
      error: 'Room not found',
    })
    return
  }

  const participants = [...room.participants.values()]
    .filter((p) => p.isOnline)
    .map((p) => ({
      id: p.id,
      name: p.name,
      positionX: p.positionX,
      positionY: p.positionY,
      isMuted: p.isMuted,
      isVideoOn: p.isVideoOn,
      isSpeaking: p.isSpeaking,
      color: p.color,
      isHost: p.isHost,
    }))

  res.json({
    success: true,
    room: {
      id: room.id,
      name: room.name,
      isRecording: room.isRecording,
      createdAt: room.createdAt,
      participants,
    },
  })
})

app.post('/api/rooms', (req: Request, res: Response) => {
  const { name, hostName } = req.body

  if (!name || !hostName) {
    res.status(400).json({
      success: false,
      error: 'Name and hostName are required',
    })
    return
  }

  const { room, participant } = roomService.createRoom(name, hostName, '')

  res.status(201).json({
    success: true,
    room: {
      id: room.id,
      name: room.name,
      createdAt: room.createdAt,
    },
    participant: {
      id: participant.id,
      name: participant.name,
      isHost: participant.isHost,
    },
  })
})

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Error:', error)
  res.status(500).json({
    success: false,
    error: 'Server internal error',
  })
})

app.use((req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'API not found',
  })
})

export default app
