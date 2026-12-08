/**
 * Detecção dos pontos do corpo com MediaPipe Pose Landmarker, no próprio aparelho.
 * O vídeo da câmera nunca sai do celular: só os pontos (números) são usados.
 */
import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision'
import type { Ponto } from './geometria'

const VERSAO = '1.3.0'
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${VERSAO}/wasm`
const MODELO = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task'

let carregando: Promise<PoseLandmarker> | null = null

async function criar(delegate: 'GPU' | 'CPU') {
  const arquivos = await FilesetResolver.forVisionTasks(WASM)
  return PoseLandmarker.createFromOptions(arquivos, {
    baseOptions: { modelAssetPath: MODELO, delegate },
    runningMode: 'VIDEO',
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  })
}

/** Carrega o modelo uma vez só (usa a placa de vídeo se der; senão, o processador). */
export function carregarDetector(): Promise<PoseLandmarker> {
  carregando ??= criar('GPU').catch(() => criar('CPU'))
  carregando.catch(() => { carregando = null })
  return carregando
}

/**
 * Pontos do corpo num quadro do vídeo, com x e y na mesma escala
 * (x multiplicado pela proporção do vídeo), ou null se ninguém aparece.
 */
export function detectar(detector: PoseLandmarker, video: HTMLVideoElement, t: number): Ponto[] | null {
  const r = detector.detectForVideo(video, t)
  const pontos = r.landmarks[0]
  if (!pontos) return null
  const proporcao = video.videoWidth / (video.videoHeight || 1)
  return pontos.map((p) => ({ x: p.x * proporcao, y: p.y, visibility: p.visibility }))
}

/** Ligações entre os pontos, para desenhar o esqueleto sobre o vídeo. */
export const LIGACOES: [number, number][] = [
  [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
  [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28],
  [27, 31], [28, 32],
]
