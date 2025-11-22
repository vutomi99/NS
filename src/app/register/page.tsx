"use client"

import React, { useState } from 'react'
import {
  Box,
  Typography,
  Paper,
  Grid,
  TextField,
  Button,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Stepper,
  Step,
  StepLabel,
  Alert,
  CircularProgress,
  Card,
  CardContent,
  Divider,
  Chip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions
} from '@mui/material'
import { styled } from '@mui/material/styles'
import DirectionsCarIcon from '@mui/icons-material/DirectionsCar'
import PersonIcon from '@mui/icons-material/Person'
import VerifiedIcon from '@mui/icons-material/Verified'
import SecurityIcon from '@mui/icons-material/Security'
import { useRouter } from 'next/navigation'

const StyledPaper = styled(Paper)(({ theme }) => ({
  padding: theme.spacing(4),
  background: theme.palette.mode === 'dark' 
    ? 'linear-gradient(180deg, rgba(255,255,255,0.08), rgba(255,255,255,0.04))'
    : 'linear-gradient(180deg, rgba(13, 71, 161, 0.05), rgba(13, 71, 161, 0.02))',
  border: `1px solid ${theme.palette.divider}`,
  boxShadow: theme.palette.mode === 'dark' 
    ? '0 8px 32px rgba(0,0,0,0.8)' 
    : '0 8px 32px rgba(13, 71, 161, 0.15)',
}))

const steps = ['Vehicle Information', 'Owner Details', 'Review & Submit']

const provinceOptions = [
  { value: 'GP', label: 'Gauteng (GP)' },
  { value: 'WC', label: 'Western Cape (WC)' },
  { value: 'KZN', label: 'KwaZulu-Natal (KZN)' },
  { value: 'EC', label: 'Eastern Cape (EC)' },
  { value: 'FS', label: 'Free State (FS)' },
  { value: 'LP', label: 'Limpopo (LP)' },
  { value: 'MP', label: 'Mpumalanga (MP)' },
  { value: 'NC', label: 'Northern Cape (NC)' },
  { value: 'NW', label: 'North West (NW)' }
]

const vehicleMakes = [
  'Toyota', 'Ford', 'Volkswagen', 'Honda', 'Nissan', 'BMW', 'Mercedes-Benz',
  'Hyundai', 'Kia', 'Mazda', 'Audi', 'Chevrolet', 'Isuzu', 'Mitsubishi',
  'Renault', 'Peugeot', 'Volvo', 'Land Rover', 'Jeep', 'Suzuki', 'Other'
]

const fuelTypes = ['Petrol', 'Diesel', 'Electric', 'Hybrid', 'LPG', 'CNG']
const vehicleTypes = ['Passenger', 'Commercial', 'Motorcycle', 'Truck', 'Bus', 'Trailer']

export default function RegisterVehiclePage() {
  const router = useRouter()
  const [activeStep, setActiveStep] = useState(0)
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)

  // Vehicle Information
  const [registrationNumber, setRegistrationNumber] = useState('')
  const [make, setMake] = useState('')
  const [model, setModel] = useState('')
  const [year, setYear] = useState('')
  const [color, setColor] = useState('')
  const [vin, setVin] = useState('')
  const [engineNumber, setEngineNumber] = useState('')
  const [vehicleType, setVehicleType] = useState('Passenger')
  const [fuelType, setFuelType] = useState('Petrol')
  const [province, setProvince] = useState('GP')

  // Owner Details
  const [ownerIdNumber, setOwnerIdNumber] = useState('')
  const [ownerFirstName, setOwnerFirstName] = useState('')
  const [ownerLastName, setOwnerLastName] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [ownerPhone, setOwnerPhone] = useState('')
  const [ownerPassword, setOwnerPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [licenseNumber, setLicenseNumber] = useState('')
  const [insurancePolicyNumber, setInsurancePolicyNumber] = useState('')

  const [formErrors, setFormErrors] = useState<{[key: string]: string}>({})

  const validateStep = (step: number): boolean => {
    const errors: {[key: string]: string} = {}

    if (step === 0) {
      if (!registrationNumber) errors.registrationNumber = 'Registration number is required'
      else if (!/^[A-Z]{1,3}\s?\d{1,4}\s?[A-Z]{1,3}\s?(GP|EC|FS|KZN|LP|MP|NC|NW|WC)$/i.test(registrationNumber)) {
        errors.registrationNumber = 'Invalid format. Use: ABC 123 DEF GP'
      }
      if (!make) errors.make = 'Vehicle make is required'
      if (!model) errors.model = 'Vehicle model is required'
      if (!year) errors.year = 'Year is required'
      else if (parseInt(year) < 1980 || parseInt(year) > new Date().getFullYear() + 1) {
        errors.year = 'Invalid year'
      }
    }

    if (step === 1) {
      if (!ownerIdNumber) errors.ownerIdNumber = 'ID number is required'
      else if (!/^\d{13}$/.test(ownerIdNumber)) {
        errors.ownerIdNumber = 'ID number must be 13 digits'
      }
      if (!ownerFirstName) errors.ownerFirstName = 'First name is required'
      if (!ownerLastName) errors.ownerLastName = 'Last name is required'
      if (!ownerEmail) errors.ownerEmail = 'Email is required'
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(ownerEmail)) {
        errors.ownerEmail = 'Invalid email format'
      }
      if (!ownerPassword) errors.ownerPassword = 'Password is required'
      else if (ownerPassword.length < 6) {
        errors.ownerPassword = 'Password must be at least 6 characters'
      }
      if (!confirmPassword) errors.confirmPassword = 'Please confirm your password'
      else if (ownerPassword !== confirmPassword) {
        errors.confirmPassword = 'Passwords do not match'
      }
      if (ownerPhone && !/^(\+27|0)[0-9]{9}$/.test(ownerPhone)) {
        errors.ownerPhone = 'Invalid phone number format'
      }
    }

    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleNext = () => {
    if (validateStep(activeStep)) {
      setActiveStep(prev => prev + 1)
    }
  }

  const handleBack = () => {
    setActiveStep(prev => prev - 1)
  }

  const handleSubmit = async () => {
    if (!validateStep(1)) return

    console.log('=== Starting Vehicle Registration ===');
    setLoading(true)
    setError(null)

    const registrationData = {
      registrationNumber: registrationNumber.toUpperCase(),
      ownerId: ownerIdNumber,
      make,
      model,
      year: parseInt(year),
      color,
      vin,
      ownerFirstName,
      ownerLastName,
      ownerEmail,
      ownerPhone,
      ownerPassword,
      ownerIdNumber,
      licenseNumber,
      insurancePolicyNumber,
      engineNumber,
      vehicleType,
      fuelType
    };

    console.log('Registration data to submit:', registrationData);

    try {
      const response = await fetch('/api/vehicles/register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(registrationData)
      })

      console.log('Response status:', response.status);
      console.log('Response ok:', response.ok);

      const result = await response.json()
      console.log('Response data:', result);

      if (result.success) {
        console.log('Registration successful');
        setSuccess(true)
        setConfirmDialogOpen(true)
      } else {
        console.log('Registration failed:', result.error);
        setError(result.error || 'Registration failed')
      }
    } catch (error) {
      console.error('Registration network error:', error)
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCloseSuccessDialog = () => {
    setConfirmDialogOpen(false)
    router.push('/login')
  }

  const renderStepContent = (step: number) => {
    switch (step) {
      case 0:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <DirectionsCarIcon color="primary" />
                Vehicle Information
              </Typography>
              <Divider sx={{ mb: 3 }} />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Registration Number"
                value={registrationNumber}
                onChange={(e) => setRegistrationNumber(e.target.value.toUpperCase())}
                error={!!formErrors.registrationNumber}
                helperText={formErrors.registrationNumber || 'Format: ABC 123 DEF GP'}
                placeholder="ABC 123 DEF GP"
              />
            </Grid>
            
            <Grid item xs={12} md={6}>
              <FormControl fullWidth error={!!formErrors.province}>
                <InputLabel>Province</InputLabel>
                <Select
                  value={province}
                  onChange={(e) => setProvince(e.target.value)}
                  label="Province"
                >
                  {provinceOptions.map((option) => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth error={!!formErrors.make}>
                <InputLabel>Vehicle Make</InputLabel>
                <Select
                  value={make}
                  onChange={(e) => setMake(e.target.value)}
                  label="Vehicle Make"
                >
                  {vehicleMakes.map((makeName) => (
                    <MenuItem key={makeName} value={makeName}>
                      {makeName}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
              {formErrors.make && (
                <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
                  {formErrors.make}
                </Typography>
              )}
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Vehicle Model"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                error={!!formErrors.model}
                helperText={formErrors.model}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                error={!!formErrors.year}
                helperText={formErrors.year}
                inputProps={{ min: 1980, max: new Date().getFullYear() + 1 }}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <TextField
                fullWidth
                label="Color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} md={4}>
              <FormControl fullWidth>
                <InputLabel>Fuel Type</InputLabel>
                <Select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  label="Fuel Type"
                >
                  {fuelTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth>
                <InputLabel>Vehicle Type</InputLabel>
                <Select
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  label="Vehicle Type"
                >
                  {vehicleTypes.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="VIN Number (Optional)"
                value={vin}
                onChange={(e) => setVin(e.target.value.toUpperCase())}
                helperText="17-character Vehicle Identification Number"
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Engine Number (Optional)"
                value={engineNumber}
                onChange={(e) => setEngineNumber(e.target.value)}
              />
            </Grid>
          </Grid>
        )

      case 1:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <PersonIcon color="primary" />
                Owner Details
              </Typography>
              <Divider sx={{ mb: 3 }} />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="ID Number"
                value={ownerIdNumber}
                onChange={(e) => setOwnerIdNumber(e.target.value)}
                error={!!formErrors.ownerIdNumber}
                helperText={formErrors.ownerIdNumber || '13-digit South African ID number'}
                inputProps={{ maxLength: 13 }}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Driver's License Number (Optional)"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="First Name"
                value={ownerFirstName}
                onChange={(e) => setOwnerFirstName(e.target.value)}
                error={!!formErrors.ownerFirstName}
                helperText={formErrors.ownerFirstName}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Last Name"
                value={ownerLastName}
                onChange={(e) => setOwnerLastName(e.target.value)}
                error={!!formErrors.ownerLastName}
                helperText={formErrors.ownerLastName}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Email Address"
                type="email"
                value={ownerEmail}
                onChange={(e) => setOwnerEmail(e.target.value)}
                error={!!formErrors.ownerEmail}
                helperText={formErrors.ownerEmail || 'Required for account creation'}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Phone Number (Optional)"
                value={ownerPhone}
                onChange={(e) => setOwnerPhone(e.target.value)}
                error={!!formErrors.ownerPhone}
                helperText={formErrors.ownerPhone || 'Format: +27123456789 or 0123456789'}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Password"
                type="password"
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                error={!!formErrors.ownerPassword}
                helperText={formErrors.ownerPassword || 'Minimum 6 characters'}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={!!formErrors.confirmPassword}
                helperText={formErrors.confirmPassword}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Insurance Policy Number (Optional)"
                value={insurancePolicyNumber}
                onChange={(e) => setInsurancePolicyNumber(e.target.value)}
                helperText="Vehicle insurance policy number"
              />
            </Grid>
          </Grid>
        )

      case 2:
        return (
          <Grid container spacing={3}>
            <Grid item xs={12}>
              <Typography variant="h6" gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <VerifiedIcon color="primary" />
                Review & Confirm
              </Typography>
              <Divider sx={{ mb: 3 }} />
            </Grid>

            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}>
                    Vehicle Information
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Registration:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{registrationNumber}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Make/Model:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{make} {model}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Year:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{year}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Type:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{vehicleType}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Fuel:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{fuelType}</Typography>
                    </Box>
                    {color && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Color:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{color}</Typography>
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12} md={6}>
              <Card variant="outlined">
                <CardContent>
                  <Typography variant="subtitle1" gutterBottom sx={{ fontWeight: 600 }}>
                    Owner Information
                  </Typography>
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Name:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{ownerFirstName} {ownerLastName}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">ID Number:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{ownerIdNumber}</Typography>
                    </Box>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                      <Typography variant="body2" color="text.secondary">Email:</Typography>
                      <Typography variant="body2" sx={{ fontWeight: 500 }}>{ownerEmail}</Typography>
                    </Box>
                    {ownerPhone && (
                      <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="text.secondary">Phone:</Typography>
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{ownerPhone}</Typography>
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>

            <Grid item xs={12}>
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  By submitting this registration, you confirm that all information provided is accurate. 
                  An account will be created for the vehicle owner, and a confirmation email will be sent.
                </Typography>
              </Alert>
            </Grid>
          </Grid>
        )

      default:
        return null
    }
  }

  return (
    <Box sx={{ minHeight: '100vh', bgcolor: 'background.default', p: 3 }}>
      <Box sx={{ maxWidth: 900, mx: 'auto' }}>
        {/* Header */}
        <Box sx={{ textAlign: 'center', mb: 4 }}>
          <Typography variant="h3" sx={{ fontWeight: 700, color: 'primary.main', mb: 1 }}>
            Vehicle Registration
          </Typography>
          <Typography variant="h6" color="text.secondary">
            Register your vehicle in the Traffic Management System
          </Typography>
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2, gap: 1 }}>
           
            <Chip 
              icon={<VerifiedIcon />} 
              label="Secure Registration" 
              color="success" 
              variant="outlined" 
            />
          </Box>
        </Box>

        <StyledPaper>
          {/* Stepper */}
          <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
            {steps.map((label) => (
              <Step key={label}>
                <StepLabel>{label}</StepLabel>
              </Step>
            ))}
          </Stepper>

          {/* Error Alert */}
          {error && (
            <Alert severity="error" sx={{ mb: 3 }}>
              {error}
            </Alert>
          )}

          {/* Step Content */}
          {renderStepContent(activeStep)}

          {/* Navigation Buttons */}
          <Box sx={{ display: 'flex', flexDirection: 'row', pt: 4 }}>
            <Button
              color="inherit"
              disabled={activeStep === 0 || loading}
              onClick={handleBack}
              sx={{ mr: 1 }}
            >
              Back
            </Button>
            <Box sx={{ flex: '1 1 auto' }} />
            {activeStep === steps.length - 1 ? (
              <Button 
                variant="contained" 
                onClick={handleSubmit}
                disabled={loading}
                startIcon={loading ? <CircularProgress size={20} /> : <VerifiedIcon />}
                sx={{ minWidth: 150 }}
              >
                {loading ? 'Registering...' : 'Register Vehicle'}
              </Button>
            ) : (
              <Button variant="contained" onClick={handleNext}>
                Next
              </Button>
            )}
          </Box>
        </StyledPaper>

        {/* Success Dialog */}
        <Dialog open={confirmDialogOpen} onClose={handleCloseSuccessDialog} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ textAlign: 'center' }}>
            <VerifiedIcon color="success" sx={{ fontSize: 48, mb: 1 }} />
            <Typography variant="h5" sx={{ fontWeight: 600 }}>
              Registration Successful!
            </Typography>
          </DialogTitle>
          <DialogContent>
            <Typography variant="body1" sx={{ textAlign: 'center', mb: 2 }}>
              Your vehicle <strong>{registrationNumber}</strong> has been successfully registered.
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
              An account has been created for {ownerFirstName} {ownerLastName}. 
              Please check your email for login credentials.
            </Typography>
          </DialogContent>
          <DialogActions sx={{ justifyContent: 'center', pb: 3 }}>
            <Button variant="contained" onClick={handleCloseSuccessDialog} size="large">
              Continue to Login
            </Button>
          </DialogActions>
        </Dialog>

        {/* Footer */}
        <Box sx={{ textAlign: 'center', mt: 4 }}>
          <Typography variant="body2" color="text.secondary">
            Already have an account?{' '}
            <Button 
              color="primary" 
              onClick={() => router.push('/login')}
              sx={{ textTransform: 'none', p: 0, minWidth: 'auto' }}
            >
              Sign in here
            </Button>
          </Typography>
        </Box>
      </Box>
    </Box>
  )
}