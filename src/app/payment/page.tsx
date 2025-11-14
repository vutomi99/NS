'use client'

import { useState, useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import {
  Card,
  CardContent,
  CardHeader,
  Button,
  TextField,
  Typography,
  Box,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  RadioGroup,
  FormControlLabel,
  Radio,
  FormControl,
  FormLabel,
  Divider
} from '@mui/material'
import {
  Payment as PaymentIcon,
  Security as SecurityIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon
} from '@mui/icons-material'

interface ViolationInfo {
  transactionId: string
  violationType: string
  location: string
  dateTime: string
  amount: number
  vehicleNumber: string
  officerName: string
  status: string
}

export default function PaymentPage() {
  const searchParams = useSearchParams()
  const transactionId = searchParams.get('id')
  
  const [activeStep, setActiveStep] = useState(0)
  const [violation, setViolation] = useState<ViolationInfo | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('credit_card')
  const [paymentDetails, setPaymentDetails] = useState({
    cardNumber: '',
    expiryDate: '',
    cvv: '',
    cardHolder: '',
    phoneNumber: '',
    email: ''
  })

  const steps = ['Verify Violation', 'Payment Details', 'Process Payment', 'Access Evidence']

  useEffect(() => {
    if (transactionId) {
      fetchViolationInfo()
    }
  }, [transactionId])

  const fetchViolationInfo = async () => {
    setLoading(true)
    try {
      // Mock violation data - in real app, fetch from API
      const mockViolation: ViolationInfo = {
        transactionId: transactionId || '',
        violationType: 'Speeding',
        location: 'Main Street & 1st Avenue',
        dateTime: '2025-11-14 10:30 AM',
        amount: 150.00,
        vehicleNumber: 'ABC-123-GP',
        officerName: 'Officer Johnson',
        status: 'Pending Payment'
      }
      setViolation(mockViolation)
      setActiveStep(1)
    } catch (err) {
      setError('Failed to load violation information')
    }
    setLoading(false)
  }

  const processPayment = async () => {
    if (!violation) return
    
    setLoading(true)
    setError('')
    
    try {
      const response = await fetch('/api/payments/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transactionId: violation.transactionId,
          amount: violation.amount,
          paymentMethod,
          violationId: violation.transactionId, // In real app, this would be separate
          payerEmail: paymentDetails.email,
          payerPhone: paymentDetails.phoneNumber
        })
      })

      const result = await response.json()
      
      if (result.success) {
        setSuccess(true)
        setActiveStep(3)
        
        // Store payment hash for demo evidence access
        localStorage.setItem(`payment_${violation.transactionId}`, result.paymentHash)
        
        // Automatically redirect to evidence after successful payment
        setTimeout(() => {
          window.location.href = `/violation/evidence?id=${violation.transactionId}&paymentHash=${result.paymentHash}`
        }, 3000)
      } else {
        setError(result.error || 'Payment failed')
      }
    } catch (err) {
      setError('Payment processing error')
    }
    setLoading(false)
  }

  const handleInputChange = (field: string, value: string) => {
    setPaymentDetails(prev => ({ ...prev, [field]: value }))
  }

  if (!transactionId) {
    return (
      <Box sx={{ p: 3 }}>
        <Alert severity="error">
          Invalid payment link. Please check your QR code or violation notice.
        </Alert>
      </Box>
    )
  }

  return (
    <Box sx={{ maxWidth: 800, mx: 'auto', p: 3 }}>
      <Card>
        <CardHeader 
          title="Traffic Violation Payment Portal"
          subheader={`Transaction ID: ${transactionId}`}
        />
        
        <CardContent>
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }}>
              <ErrorIcon sx={{ mr: 1 }} />
              {error}
            </Alert>
          )}

          {success && (
            <Alert severity="success" sx={{ mb: 2 }}>
              <CheckIcon sx={{ mr: 1 }} />
              Payment successful! Redirecting to evidence...
            </Alert>
          )}

          {/* Step 1: Violation Information */}
          {activeStep === 1 && violation && (
            <Box>
              <Typography variant="h6" gutterBottom>
                <SecurityIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Violation Details
              </Typography>
              
              <Card variant="outlined" sx={{ mb: 3 }}>
                <CardContent>
                  <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Violation Type</Typography>
                      <Typography variant="body1">{violation.violationType}</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Amount Due</Typography>
                      <Typography variant="h6" color="primary">${violation.amount.toFixed(2)}</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Date & Time</Typography>
                      <Typography variant="body1">{violation.dateTime}</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Location</Typography>
                      <Typography variant="body1">{violation.location}</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Vehicle</Typography>
                      <Typography variant="body1">{violation.vehicleNumber}</Typography>
                    </Box>
                    <Box>
                      <Typography color="text.secondary" variant="body2">Officer</Typography>
                      <Typography variant="body1">{violation.officerName}</Typography>
                    </Box>
                  </Box>
                </CardContent>
              </Card>

              <Alert severity="info" sx={{ mb: 3 }}>
                <Typography variant="body2">
                  🔒 <strong>Evidence Protected:</strong> Full violation evidence (photos, documents) 
                  will be available after payment verification for transparency and anti-corruption purposes.
                </Typography>
              </Alert>

              <Button 
                variant="contained" 
                size="large" 
                onClick={() => setActiveStep(2)}
                startIcon={<PaymentIcon />}
              >
                Proceed to Payment
              </Button>
            </Box>
          )}

          {/* Step 2: Payment Details */}
          {activeStep === 2 && (
            <Box>
              <Typography variant="h6" gutterBottom>
                <PaymentIcon sx={{ mr: 1, verticalAlign: 'middle' }} />
                Payment Information
              </Typography>

              <Box sx={{ mb: 3 }}>
                <FormControl component="fieldset">
                  <FormLabel component="legend">Payment Method</FormLabel>
                  <RadioGroup
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    row
                  >
                    <FormControlLabel value="credit_card" control={<Radio />} label="Credit Card" />
                    <FormControlLabel value="mobile_money" control={<Radio />} label="Mobile Money" />
                    <FormControlLabel value="bank_transfer" control={<Radio />} label="Bank Transfer" />
                  </RadioGroup>
                </FormControl>
              </Box>

              {paymentMethod === 'credit_card' && (
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                  <TextField
                    fullWidth
                    label="Card Holder Name"
                    value={paymentDetails.cardHolder}
                    onChange={(e) => handleInputChange('cardHolder', e.target.value)}
                    sx={{ gridColumn: 'span 2' }}
                  />
                  <TextField
                    fullWidth
                    label="Card Number"
                    placeholder="1234 5678 9012 3456"
                    value={paymentDetails.cardNumber}
                    onChange={(e) => handleInputChange('cardNumber', e.target.value)}
                    sx={{ gridColumn: 'span 2' }}
                  />
                  <TextField
                    fullWidth
                    label="Expiry Date"
                    placeholder="MM/YY"
                    value={paymentDetails.expiryDate}
                    onChange={(e) => handleInputChange('expiryDate', e.target.value)}
                  />
                  <TextField
                    fullWidth
                    label="CVV"
                    placeholder="123"
                    value={paymentDetails.cvv}
                    onChange={(e) => handleInputChange('cvv', e.target.value)}
                  />
                </Box>
              )}

              <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2, mt: 2 }}>
                <TextField
                  fullWidth
                  label="Email"
                  type="email"
                  value={paymentDetails.email}
                  onChange={(e) => handleInputChange('email', e.target.value)}
                />
                <TextField
                  fullWidth
                  label="Phone Number"
                  value={paymentDetails.phoneNumber}
                  onChange={(e) => handleInputChange('phoneNumber', e.target.value)}
                />
              </Box>

              <Divider sx={{ my: 3 }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="h6">
                  Total Amount: ${violation?.amount.toFixed(2)}
                </Typography>
                <Box>
                  <Button sx={{ mr: 1 }} onClick={() => setActiveStep(1)}>
                    Back
                  </Button>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={processPayment}
                    disabled={loading}
                    startIcon={loading ? <CircularProgress size={20} /> : <PaymentIcon />}
                  >
                    {loading ? 'Processing...' : 'Pay Now'}
                  </Button>
                </Box>
              </Box>
            </Box>
          )}

          {/* Step 3: Success */}
          {activeStep === 3 && success && (
            <Box sx={{ textAlign: 'center' }}>
              <CheckIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
              <Typography variant="h5" gutterBottom>
                Payment Successful!
              </Typography>
              <Typography variant="body1" sx={{ mb: 3 }}>
                Your payment has been processed. You now have access to the complete violation evidence.
              </Typography>
              <Alert severity="success" sx={{ mb: 3 }}>
                <Typography variant="body2">
                  🔓 <strong>Evidence Unlocked:</strong> You can now view all photos, documents, 
                  and details related to this violation.
                </Typography>
              </Alert>
              <Button
                variant="contained"
                size="large"
                href={`/violation/evidence?id=${transactionId}`}
              >
                View Violation Evidence
              </Button>
            </Box>
          )}

          {loading && activeStep < 2 && (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 3 }}>
              <CircularProgress />
            </Box>
          )}
        </CardContent>
      </Card>
    </Box>
  )
}