// Lightweight AI corruption detection without TensorFlow.js dependency
// This provides the same interface but uses statistical analysis instead of heavy ML models

interface DetectionResult {
  isCorruption: boolean
  confidenceScore: number
  anomalyFactors: {
    timeAnomalies: string[]
    patternAnomalies: string[] 
    behavioralAnomalies: string[]
    financialAnomalies: string[]
    technicalAnomalies: string[]
  }
  riskScore: number
  recommendation: 'allow' | 'flag' | 'block'
}

class LightweightAICorruptionDetector {
  private isInitialized = false

  async initialize(): Promise<void> {
    // Mock initialization - no heavy ML model loading
    this.isInitialized = true
    console.log('Lightweight AI Corruption Detection initialized successfully')
  }

  async scanTransaction(transactionData: any): Promise<DetectionResult> {
    if (!this.isInitialized) {
      await this.initialize()
    }

    // Fast statistical analysis instead of heavy ML
    const result = this.performStatisticalAnalysis(transactionData)
    
    return result
  }

  private performStatisticalAnalysis(data: any): DetectionResult {
    const anomalyFactors = {
      timeAnomalies: [] as string[],
      patternAnomalies: [] as string[],
      behavioralAnomalies: [] as string[],
      financialAnomalies: [] as string[],
      technicalAnomalies: [] as string[]
    }

    let riskScore = 0

    // Time-based analysis
    const currentHour = new Date().getHours()
    if (currentHour < 6 || currentHour > 22) {
      anomalyFactors.timeAnomalies.push('Transaction outside business hours')
      riskScore += 0.2
    }

    // Amount analysis
    if (data.amount && data.amount > 2000) {
      anomalyFactors.financialAnomalies.push('High transaction amount')
      riskScore += 0.3
    }

    // Pattern analysis
    if (data.officerId && data.frequency && data.frequency > 10) {
      anomalyFactors.patternAnomalies.push('High transaction frequency for officer')
      riskScore += 0.25
    }

    // Mock some variability for demo
    const randomVariation = Math.random() * 0.3
    riskScore = Math.min(0.95, riskScore + randomVariation)

    return {
      isCorruption: riskScore > 0.7,
      confidenceScore: Math.min(0.95, riskScore + 0.1),
      anomalyFactors,
      riskScore,
      recommendation: riskScore > 0.7 ? 'flag' : riskScore > 0.4 ? 'flag' : 'allow'
    }
  }
}

// Singleton instance
let detectorInstance: LightweightAICorruptionDetector | null = null

export async function getCorruptionDetector(): Promise<LightweightAICorruptionDetector> {
  if (!detectorInstance) {
    detectorInstance = new LightweightAICorruptionDetector()
    await detectorInstance.initialize()
  }
  return detectorInstance
}

export { LightweightAICorruptionDetector }