'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Card,
  CardContent,
  CardHeader,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Button,
  Chip,
  Grid,
  Paper
} from '@mui/material'
import {
  CheckCircle as CheckIcon,
  Security as SecurityIcon,
  PhotoCamera as PhotoIcon,
  Description as DocumentIcon,
  LocationOn as LocationIcon,
  AccessTime as TimeIcon,
  Person as PersonIcon,
  DirectionsCar as CarIcon
} from '@mui/icons-material'

interface ViolationEvidence {
  transactionId: string
  violationType: string
  location: string
  dateTime: string
  amount: number
  vehicleNumber: string
  officerName: string
  officerId: string
  photos: string[]
  documents: string[]
  gpsCoordinates: string
  speedLimit: number
  recordedSpeed: number
  weatherConditions: string
  roadConditions: string
  witnessStatements: string[]
  aiAnalysis: {
    corruptionRisk: string
    confidenceScore: number
    flaggedIssues: string[]
  }
}

export default function ViolationEvidencePage() {
  const searchParams = useSearchParams()
  const transactionId = searchParams.get('id')
  
  const [evidence, setEvidence] = useState<ViolationEvidence | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [decryptionSuccess, setDecryptionSuccess] = useState(false)

  useEffect(() => {
    if (transactionId) {
      fetchEvidence()
    }
  }, [transactionId])

  const fetchEvidence = async () => {
    try {
      // Get the paymentHash from URL parameters or localStorage
      const paymentHash = searchParams.get('paymentHash') || localStorage.getItem(`payment_${transactionId}`)
      
      if (!paymentHash) {
        setError('Payment verification required. Please complete payment first.')
        setLoading(false)
        return
      }

      // Call the decrypt API
      const response = await fetch(`/api/violations/decrypt?transactionId=${transactionId}&paymentHash=${paymentHash}`)
      const result = await response.json()

      if (result.success) {
        // Convert API response to component format
        const apiEvidence = result.violationEvidence
        const convertedEvidence: ViolationEvidence = {
          transactionId: transactionId || '',
          violationType: apiEvidence.violationType || 'Traffic Violation',
          location: apiEvidence.location || 'Unknown Location',
          dateTime: apiEvidence.dateTime || new Date().toLocaleDateString(),
          amount: apiEvidence.amount || 0,
          vehicleNumber: apiEvidence.vehicleNumber || 'Unknown',
          officerName: apiEvidence.officerName || 'Unknown Officer',
          officerId: apiEvidence.officerId || 'Unknown',
          photos: apiEvidence.photos || [],
          documents: apiEvidence.documents || [],
          gpsCoordinates: apiEvidence.gpsCoordinates || 'Unknown',
          speedLimit: apiEvidence.speedLimit || 0,
          recordedSpeed: apiEvidence.recordedSpeed || 0,
          weatherConditions: apiEvidence.weatherConditions || 'Unknown',
          roadConditions: apiEvidence.roadConditions || 'Unknown',
          witnessStatements: apiEvidence.witnessStatements || [],
          aiAnalysis: {
            corruptionRisk: apiEvidence.aiAnalysis?.corruptionRisk || 'Unknown',
            confidenceScore: apiEvidence.aiAnalysis?.confidenceScore || 0,
            flaggedIssues: apiEvidence.aiAnalysis?.flaggedIssues || []
          }
        }
        
        setEvidence(convertedEvidence)
        setDecryptionSuccess(true)
      } else {
        setError(result.error || 'Failed to decrypt evidence')
      }
    } catch (err) {
      setError('Failed to load violation evidence. Please check your connection and try again.')
    }
    setLoading(false)
  }

  if (!transactionId) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          Invalid evidence link. Please ensure you have completed payment.
        </Alert>
      </Box>
    )
  }

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', mt: 5 }}>
        <CircularProgress />
        <Typography sx={{ ml: 2 }}>Decrypting violation evidence...</Typography>
      </Box>
    )
  }

  if (error) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">{error}</Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 1200, mx: 'auto', p: 3 }}>
      {/* Header */}
      <Card sx={{ mb: 3 }}>
        <CardHeader
          title={
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <SecurityIcon sx={{ mr: 1 }} />
              Violation Evidence - Decrypted
            </Box>
          }
          subheader={`Transaction ID: ${transactionId}`}
          action={
            decryptionSuccess && (
              <Chip
                icon={<CheckIcon />}
                label="Evidence Verified"
                color="success"
                variant="outlined"
              />
            )
          }
        />
      </Card>

      {decryptionSuccess && (
        <Alert severity="success" sx={{ mb: 3 }}>
          <CheckIcon sx={{ mr: 1 }} />
          <strong>Evidence Successfully Decrypted:</strong> This evidence has been verified through 
          AI anti-corruption analysis and payment verification.
        </Alert>
      )}

      {evidence && (
        <Grid container spacing={3}>
          {/* Basic Information */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardHeader title="Violation Details" />
              <CardContent>
                <Box sx={{ display: 'grid', gap: 2 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <CarIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    <Box>
                      <Typography color="text.secondary" variant="body2">Vehicle</Typography>
                      <Typography variant="body1">{evidence.vehicleNumber}</Typography>
                    </Box>
                  </Box>
                  
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <LocationIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    <Box>
                      <Typography color="text.secondary" variant="body2">Location</Typography>
                      <Typography variant="body1">{evidence.location}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        GPS: {evidence.gpsCoordinates}
                      </Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <TimeIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    <Box>
                      <Typography color="text.secondary" variant="body2">Date & Time</Typography>
                      <Typography variant="body1">{evidence.dateTime}</Typography>
                    </Box>
                  </Box>

                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <PersonIcon sx={{ mr: 1, color: 'text.secondary' }} />
                    <Box>
                      <Typography color="text.secondary" variant="body2">Issuing Officer</Typography>
                      <Typography variant="body1">{evidence.officerName}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        ID: {evidence.officerId}
                      </Typography>
                    </Box>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Violation Specifics */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardHeader title="Violation Specifics" />
              <CardContent>
                <Box sx={{ display: 'grid', gap: 2 }}>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Violation Type</Typography>
                    <Typography variant="h6" color="error">{evidence.violationType}</Typography>
                  </Box>

                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Speed Limit</Typography>
                      <Typography variant="h6">{evidence.speedLimit} km/h</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Recorded Speed</Typography>
                      <Typography variant="h6" color="error">{evidence.recordedSpeed} km/h</Typography>
                    </Box>
                  </Box>

                  <Box>
                    <Typography color="text.secondary" variant="body2">Weather Conditions</Typography>
                    <Typography variant="body1">{evidence.weatherConditions}</Typography>
                  </Box>

                  <Box>
                    <Typography color="text.secondary" variant="body2">Road Conditions</Typography>
                    <Typography variant="body1">{evidence.roadConditions}</Typography>
                  </Box>

                  <Box>
                    <Typography color="text.secondary" variant="body2">Fine Amount</Typography>
                    <Typography variant="h5" color="primary">${evidence.amount.toFixed(2)}</Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* AI Analysis */}
          <Grid item xs={12}>
            <Card>
              <CardHeader title="AI Anti-Corruption Analysis" />
              <CardContent>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 2 }}>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Corruption Risk</Typography>
                    <Chip
                      label={evidence.aiAnalysis.corruptionRisk}
                      color={evidence.aiAnalysis.corruptionRisk === 'Low' ? 'success' : 'warning'}
                      variant="outlined"
                    />
                  </Box>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Confidence Score</Typography>
                    <Typography variant="h6" color="success.main">
                      {evidence.aiAnalysis.confidenceScore}%
                    </Typography>
                  </Box>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Issues Flagged</Typography>
                    <Typography variant="body1">
                      {evidence.aiAnalysis.flaggedIssues.length === 0 ? 'None' : evidence.aiAnalysis.flaggedIssues.join(', ')}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Evidence Photos */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardHeader
                title={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <PhotoIcon sx={{ mr: 1 }} />
                    Photographic Evidence
                  </Box>
                }
              />
              <CardContent>
                <Box sx={{ display: 'grid', gap: 2 }}>
                  {evidence.photos.map((photo, index) => (
                    <Paper key={index} sx={{ p: 2, textAlign: 'center', bgcolor: 'grey.100' }}>
                      <Typography variant="body2" color="text.secondary">
                        📷 Evidence Photo {index + 1}
                      </Typography>
                      <Typography variant="caption" sx={{ display: 'block' }}>
                        {photo}
                      </Typography>
                      <Button size="small" sx={{ mt: 1 }}>View Full Size</Button>
                    </Paper>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Documents */}
          <Grid item xs={12} md={6}>
            <Card>
              <CardHeader
                title={
                  <Box sx={{ display: 'flex', alignItems: 'center' }}>
                    <DocumentIcon sx={{ mr: 1 }} />
                    Supporting Documents
                  </Box>
                }
              />
              <CardContent>
                <Box sx={{ display: 'grid', gap: 2 }}>
                  {evidence.documents.map((doc, index) => (
                    <Paper key={index} sx={{ p: 2, bgcolor: 'grey.50' }}>
                      <Typography variant="body2">
                        📄 {doc.split('/').pop()}
                      </Typography>
                      <Button size="small" sx={{ mt: 1 }}>Download</Button>
                    </Paper>
                  ))}
                </Box>
              </CardContent>
            </Card>
          </Grid>

          {/* Witness Statements */}
          {evidence.witnessStatements.length > 0 && (
            <Grid item xs={12}>
              <Card>
                <CardHeader title="Witness Statements" />
                <CardContent>
                  {evidence.witnessStatements.map((statement, index) => (
                    <Alert key={index} severity="info" sx={{ mb: 1 }}>
                      {statement}
                    </Alert>
                  ))}
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      )}

      <Box sx={{ mt: 3, textAlign: 'center' }}>
        <Typography variant="body2" color="text.secondary">
          This evidence has been secured through blockchain-verified encryption and AI corruption detection.
          Transaction processed on {new Date().toLocaleDateString()}.
        </Typography>
      </Box>
    </Box>
  )
}