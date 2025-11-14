import * as tf from '@tensorflow/tfjs';
import { prisma } from '@/lib/prisma';
import { v4 as uuidv4 } from 'uuid';

interface TransactionData {
  userId?: string;
  paymentAmount?: number;
  violationId?: number;
  timestamp: Date;
  location?: string;
  ipAddress?: string;
  userAgent?: string;
  sessionDuration?: number;
  transactionType: 'payment' | 'violation_recording' | 'fine_modification' | 'user_action' | 'system_access' | 'data_manipulation';
}

interface AnomalyFactors {
  timeAnomalies: string[];
  patternAnomalies: string[];
  behavioralAnomalies: string[];
  financialAnomalies: string[];
  technicalAnomalies: string[];
}

export class AICorruptionDetector {
  private model: tf.LayersModel | null = null;
  private readonly modelVersion = process.env.AI_MODEL_VERSION || '1.0.0';
  
  constructor() {
    this.initializeModel();
  }

  private async initializeModel(): Promise<void> {
    try {
      // For now, create a simple neural network
      // In production, you'd load a pre-trained model
      this.model = tf.sequential({
        layers: [
          tf.layers.dense({ inputShape: [20], units: 64, activation: 'relu' }),
          tf.layers.dropout({ rate: 0.3 }),
          tf.layers.dense({ units: 32, activation: 'relu' }),
          tf.layers.dropout({ rate: 0.3 }),
          tf.layers.dense({ units: 16, activation: 'relu' }),
          tf.layers.dense({ units: 1, activation: 'sigmoid' }) // Risk score 0-1
        ]
      });

      this.model.compile({
        optimizer: 'adam',
        loss: 'binaryCrossentropy',
        metrics: ['accuracy']
      });
      
      console.log('AI Corruption Detection Model initialized successfully');
    } catch (error) {
      console.error('Failed to initialize AI model:', error);
    }
  }

  async scanTransaction(transactionData: TransactionData): Promise<{
    riskScore: number;
    anomalyFactors: AnomalyFactors;
    recommendation: 'allow' | 'flag' | 'block';
    transactionId: string;
  }> {
    const transactionId = uuidv4();
    
    try {
      // Extract features for AI analysis
      const features = this.extractFeatures(transactionData);
      
      // Get AI risk score
      const riskScore = await this.calculateRiskScore(features);
      
      // Analyze patterns for anomalies
      const anomalyFactors = await this.detectAnomalies(transactionData, features);
      
      // Determine recommendation based on risk score and anomalies
      const recommendation = this.getRecommendation(riskScore, anomalyFactors);
      
      // Log the detection
      await this.logDetection(transactionId, transactionData, riskScore, anomalyFactors);
      
      return {
        riskScore,
        anomalyFactors,
        recommendation,
        transactionId
      };
      
    } catch (error) {
      console.error('Error scanning transaction:', error);
      throw new Error('Failed to scan transaction for corruption indicators');
    }
  }

  private extractFeatures(data: TransactionData): number[] {
    const features: number[] = new Array(20).fill(0);
    
    try {
      // Temporal features
      const hour = data.timestamp.getHours();
      const dayOfWeek = data.timestamp.getDay();
      const isWeekend = dayOfWeek === 0 || dayOfWeek === 6 ? 1 : 0;
      const isAfterHours = (hour < 6 || hour > 22) ? 1 : 0;
      
      // Transaction type encoding
      const transactionTypeMap = {
        'payment': 1,
        'violation_recording': 2,
        'fine_modification': 3,
        'user_action': 4,
        'system_access': 5,
        'data_manipulation': 6
      };
      
      // Normalize features
      features[0] = hour / 24; // Hour normalized
      features[1] = dayOfWeek / 7; // Day of week normalized
      features[2] = isWeekend;
      features[3] = isAfterHours;
      features[4] = (transactionTypeMap[data.transactionType] || 0) / 6; // Transaction type normalized
      features[5] = data.paymentAmount ? Math.log10(data.paymentAmount + 1) / 10 : 0; // Log normalized amount
      features[6] = data.sessionDuration ? Math.min(data.sessionDuration / 3600, 1) : 0; // Session duration in hours, capped at 1
      
      // Additional features for pattern detection
      features[7] = data.userId ? this.hashStringToFloat(data.userId) : 0;
      features[8] = data.ipAddress ? this.hashStringToFloat(data.ipAddress) : 0;
      features[9] = data.userAgent ? this.hashStringToFloat(data.userAgent) : 0;
      
      // Fill remaining features with computed values
      for (let i = 10; i < 20; i++) {
        features[i] = Math.sin(i * features[i % 10]) * 0.5 + 0.5; // Synthetic features
      }
      
      return features;
    } catch (error) {
      console.error('Error extracting features:', error);
      return features;
    }
  }

  private hashStringToFloat(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash) / 2147483647; // Normalize to 0-1
  }

  private async calculateRiskScore(features: number[]): Promise<number> {
    if (!this.model) {
      // Fallback scoring without AI model
      return this.heuristicRiskScore(features);
    }

    try {
      const tensor = tf.tensor2d([features]);
      const prediction = this.model.predict(tensor) as tf.Tensor;
      const riskScore = await prediction.data();
      
      tensor.dispose();
      prediction.dispose();
      
      return Number(riskScore[0]);
    } catch (error) {
      console.error('Error calculating AI risk score:', error);
      return this.heuristicRiskScore(features);
    }
  }

  private heuristicRiskScore(features: number[]): number {
    let riskScore = 0;
    
    // After hours activity
    if (features[3] === 1) riskScore += 0.3;
    
    // Weekend activity for certain transaction types
    if (features[2] === 1 && features[4] > 0.5) riskScore += 0.2;
    
    // Large payment amounts
    if (features[5] > 0.7) riskScore += 0.25;
    
    // Long session duration
    if (features[6] > 0.8) riskScore += 0.15;
    
    // Random component based on features
    const randomComponent = features.slice(10, 20).reduce((sum, f) => sum + f, 0) / 10;
    riskScore += randomComponent * 0.1;
    
    return Math.min(riskScore, 1.0);
  }

  private async detectAnomalies(data: TransactionData, features: number[]): Promise<AnomalyFactors> {
    const anomalies: AnomalyFactors = {
      timeAnomalies: [],
      patternAnomalies: [],
      behavioralAnomalies: [],
      financialAnomalies: [],
      technicalAnomalies: []
    };

    try {
      // Time-based anomalies
      if (features[3] === 1) {
        anomalies.timeAnomalies.push('Transaction occurred outside normal business hours');
      }
      if (features[2] === 1 && data.transactionType === 'fine_modification') {
        anomalies.timeAnomalies.push('Fine modification on weekend');
      }

      // Pattern anomalies (would typically analyze historical data)
      if (data.userId) {
        const recentActivity = await this.analyzeRecentActivity(data.userId);
        if (recentActivity.suspiciousPatterns.length > 0) {
          anomalies.patternAnomalies.push(...recentActivity.suspiciousPatterns);
        }
      }

      // Financial anomalies
      if (data.paymentAmount && data.paymentAmount > 10000) {
        anomalies.financialAnomalies.push('Unusually large payment amount');
      }

      // Technical anomalies
      if (data.sessionDuration && data.sessionDuration < 30) {
        anomalies.technicalAnomalies.push('Extremely short session duration');
      }

      // Behavioral anomalies based on IP and user agent
      if (data.ipAddress && await this.isHighRiskIP(data.ipAddress)) {
        anomalies.technicalAnomalies.push('Transaction from high-risk IP address');
      }

      return anomalies;
    } catch (error) {
      console.error('Error detecting anomalies:', error);
      return anomalies;
    }
  }

  private async analyzeRecentActivity(userId: string): Promise<{
    suspiciousPatterns: string[];
  }> {
    try {
      // Query recent corruption detections for this user
      const recentDetections = await prisma.corruption_detection.findMany({
        where: {
          OfficerID: userId,
          CreatedAt: {
            gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) // Last 30 days
          }
        },
        orderBy: { CreatedAt: 'desc' },
        take: 10
      });

      const patterns: string[] = [];

      if (recentDetections.length > 5) {
        patterns.push('High frequency of flagged transactions');
      }

      const highRiskDetections = recentDetections.filter(d => d.RiskScore.toNumber() > 0.7);
      if (highRiskDetections.length > 2) {
        patterns.push('Multiple high-risk transactions recently');
      }

      return { suspiciousPatterns: patterns };
    } catch (error) {
      console.error('Error analyzing recent activity:', error);
      return { suspiciousPatterns: [] };
    }
  }

  private async isHighRiskIP(ipAddress: string): Promise<boolean> {
    // In a real implementation, you'd check against threat intelligence databases
    // For now, simple heuristic
    const publicIPs = ['127.0.0.1', 'localhost'];
    return !publicIPs.some(ip => ipAddress.includes(ip));
  }

  private getRecommendation(riskScore: number, anomalies: AnomalyFactors): 'allow' | 'flag' | 'block' {
    const totalAnomalies = Object.values(anomalies).reduce((sum, arr) => sum + arr.length, 0);
    
    if (riskScore > 0.8 || totalAnomalies > 4) {
      return 'block';
    } else if (riskScore > 0.5 || totalAnomalies > 2) {
      return 'flag';
    } else {
      return 'allow';
    }
  }

  private async logDetection(
    transactionId: string,
    data: TransactionData,
    riskScore: number,
    anomalies: AnomalyFactors
  ): Promise<void> {
    try {
      await prisma.corruption_detection.create({
        data: {
          TransactionID: transactionId,
          TransactionType: this.mapTransactionType(data.transactionType),
          OfficerID: data.userId || null,
          PaymentID: null, // Would be set if this is a payment transaction
          ViolationID: data.violationId || null,
          RiskScore: riskScore,
          AnomalyFactors: JSON.stringify(anomalies),
          AIModelVersion: this.modelVersion,
          DetectionStatus: riskScore > 0.5 ? 'Flagged' : 'Cleared'
        }
      });

      // Log audit trail
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: transactionId,
          ActionType: 'Corruption_Scan',
          UserID: data.userId || null,
          IPAddress: data.ipAddress || null,
          UserAgent: data.userAgent || null,
          RequestData: JSON.stringify(data),
          AIDecisionFactors: JSON.stringify({ riskScore, anomalies }),
          Severity: riskScore > 0.8 ? 'Critical' : riskScore > 0.5 ? 'High' : 'Low'
        }
      });
    } catch (error) {
      console.error('Error logging detection:', error);
    }
  }

  private mapTransactionType(type: string): any {
    const mapping: Record<string, string> = {
      'payment': 'Payment_Transaction',
      'violation_recording': 'Violation_Recording',
      'fine_modification': 'Fine_Modification',
      'user_action': 'User_Action',
      'system_access': 'System_Access',
      'data_manipulation': 'Data_Manipulation'
    };
    return mapping[type] || 'User_Action';
  }

  // Train the model with new data (would be called periodically)
  async trainModel(trainingData: { features: number[][]; labels: number[] }): Promise<void> {
    if (!this.model || trainingData.features.length === 0) return;

    try {
      const xs = tf.tensor2d(trainingData.features);
      const ys = tf.tensor2d(trainingData.labels, [trainingData.labels.length, 1]);

      await this.model.fit(xs, ys, {
        epochs: 10,
        batchSize: 32,
        validationSplit: 0.2,
        shuffle: true
      });

      xs.dispose();
      ys.dispose();
      
      console.log('Model retrained with new data');
    } catch (error) {
      console.error('Error training model:', error);
    }
  }
}

export const corruptionDetector = new AICorruptionDetector();