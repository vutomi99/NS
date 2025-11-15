'use client'

import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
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
  Divider,
  Card,
  CardContent
} from '@mui/material'
import {
  Payment as PaymentIcon,
  Security as SecurityIcon,
  CheckCircle as CheckIcon,
  Error as ErrorIcon,
  Receipt as ReceiptIcon
} from '@mui/icons-material'

interface PaymentModalProps {
  open: boolean
  onClose: () => void
  violation: {
    violationId: string
    amount: number
    location: string
    type: string
    transactionId: string
  } | null
  onPaymentSuccess: (paymentData: any) => void
}

export default function PaymentModal({ open, onClose, violation, onPaymentSuccess }: PaymentModalProps) {
  const [activeStep, setActiveStep] = useState(0)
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

  const steps = ['Review Violation', 'Payment Details', 'Confirm Payment']

  useEffect(() => {
    if (open && violation) {
      setActiveStep(0)
      setError('')
      setSuccess(false)
      setLoading(false)
    }
  }, [open, violation])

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
          violationId: violation.violationId,
          payerEmail: paymentDetails.email,
          payerPhone: paymentDetails.phoneNumber
        })
      })

      const result = await response.json()
      
      if (result.success) {
        setSuccess(true)
        setActiveStep(2)
        
        // Store payment info for evidence access
        localStorage.setItem(`payment_${violation.transactionId}`, result.paymentHash)
        
        // Notify parent component
        onPaymentSuccess({
          transactionId: violation.transactionId,
          paymentHash: result.paymentHash,
          amount: violation.amount
        })
        
        // Auto-close after success
        setTimeout(() => {
          onClose()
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

  const handleClose = () => {
    if (!loading) {
      onClose()
    }
  }

  if (!violation) return null

  return (
    <Dialog open={open} onClose={handleClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <ReceiptIcon sx={{ mr: 1 }} />
          Pay Traffic Violation
        </Box>
      </DialogTitle>
      
      <DialogContent>
        <Stepper activeStep={activeStep} sx={{ mb: 3 }}>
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
            Payment successful! You can now view your violation evidence.
          </Alert>
        )}

        {/* Step 0: Review Violation */}
        {activeStep === 0 && (
          <Box>
            <Card variant="outlined" sx={{ mb: 3 }}>
              <CardContent>
                <Typography variant="h6" gutterBottom color="error">
                  {violation.type} Violation
                </Typography>
                <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Location</Typography>
                    <Typography variant="body1">{violation.location}</Typography>
                  </Box>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Fine Amount</Typography>
                    <Typography variant="h6" color="primary">R{violation.amount}</Typography>
                  </Box>
                  <Box>
                    <Typography color="text.secondary" variant="body2">Transaction ID</Typography>
                    <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                      {violation.transactionId}
                    </Typography>
                  </Box>
                </Box>
              </CardContent>
            </Card>

            <Alert severity="info" sx={{ mb: 3 }}>
              <SecurityIcon sx={{ mr: 1 }} />
              <Typography variant="body2">
                Your violation evidence is encrypted for security. After payment, you'll have access 
                to view all photos, documents, and details related to this violation.
              </Typography>
            </Alert>
          </Box>
        )}

        {/* Step 1: Payment Details */}
        {activeStep === 1 && (
          <Box>
            <Box sx={{ mb: 3 }}>
              <FormControl component="fieldset">
                <FormLabel component="legend">Payment Method</FormLabel>
                <RadioGroup
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  row
                >
                  <FormControlLabel value="credit_card" control={<Radio />} label="Credit Card" />
                  <FormControlLabel value="bank_transfer" control={<Radio />} label="Bank Transfer" />
                  <FormControlLabel value="mobile_money" control={<Radio />} label="Mobile Money" />
                </RadioGroup>
              </FormControl>
            </Box>

            <Box component="form" noValidate sx={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 2 }}>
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
          </Box>
        )}

        {/* Step 2: Success */}
        {activeStep === 2 && success && (
          <Box sx={{ textAlign: 'center' }}>
            <CheckIcon sx={{ fontSize: 60, color: 'success.main', mb: 2 }} />
            <Typography variant="h5" gutterBottom>
              Payment Successful!
            </Typography>
            <Typography variant="body1" sx={{ mb: 3 }}>
              Your payment has been processed successfully. You now have access to view the complete violation evidence.
            </Typography>
            <Button
              variant="outlined"
              onClick={() => {
                window.open(`/violation/evidence?id=${violation.transactionId}`, '_blank')
              }}
            >
              View Evidence
            </Button>
          </Box>
        )}
      </DialogContent>

      <DialogActions>
        {activeStep === 0 && (
          <>
            <Button onClick={handleClose} disabled={loading}>Cancel</Button>
            <Button 
              variant="contained" 
              onClick={() => setActiveStep(1)}
              startIcon={<PaymentIcon />}
            >
              Proceed to Payment
            </Button>
          </>
        )}
        
        {activeStep === 1 && (
          <>
            <Button onClick={() => setActiveStep(0)} disabled={loading}>Back</Button>
            <Button
              variant="contained"
              onClick={processPayment}
              disabled={loading}
              startIcon={loading ? <CircularProgress size={20} /> : <PaymentIcon />}
            >
              {loading ? 'Processing...' : `Pay R${violation.amount}`}
            </Button>
          </>
        )}

        {activeStep === 2 && success && (
          <Button onClick={handleClose} variant="contained">
            Close
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}