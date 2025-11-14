"use client"

import { useRouter } from 'next/navigation'
import Image from 'next/image'
import * as React from 'react'
import { Box, Button, TextField, Typography, Paper } from '@mui/material'
import { styled } from '@mui/system'
import { Formik, Form, Field } from 'formik'
import * as Yup from 'yup'
import useAuth from '@/hooks/useAuth'

const Glass = styled(Paper)(({ theme }) => ({
  backdropFilter: 'blur(8px) saturate(120%)',
  background: 'rgba(255,255,255,0.06)',
  border: '1px solid rgba(255,255,255,0.12)',
  boxShadow: '0 8px 32px rgba(31, 38, 135, 0.37)',
  padding: theme.spacing(4),
  width: '100%',
  maxWidth: 420,
  borderRadius: 16,
}))

const schema = Yup.object().shape({
  idNumber: Yup.string()
    .matches(/^[0-9]{13}$/, 'ID must be exactly 13 digits')
    .required('ID is required'),
  password: Yup.string().min(6, 'Password too short').required('Password required'),
})

export default function LoginPage() {
  const router = useRouter()
  const { login } = useAuth()

  return (
    <Box sx={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#0f172a,#0b1220)' }}>
      <Box sx={{ position: 'absolute', top: 24, left: 24 }}>
        {/* small corner badge remains */}
        <Image src="/images/Logo.png" alt="RTM Logo" width={56} height={56} />
      </Box>

      <Glass elevation={8}>
        <Box sx={{ textAlign: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'center', mb: 1 }}>
            <Image src="/images/Logo.png" alt="RTM Logo" width={84} height={84} />
          </Box>
          <Typography variant="h5" sx={{ color: 'white', fontWeight: 700 }}>RTM Sign in</Typography>
        </Box>

        <Formik
          initialValues={{ idNumber: '', password: '' }}
          validationSchema={schema}
          onSubmit={async (values, { setSubmitting, setErrors }) => {
            try {
              await login(values.idNumber, values.password)
            } catch (err: any) {
              setErrors({ password: err?.message || 'Login failed' })
            } finally {
              setSubmitting(false)
            }
          }}
        >
          {({ errors, touched, isSubmitting }) => (
            <Form>
              <Field name="idNumber">
                {({ field }: any) => (
                  <TextField
                    fullWidth
                    variant="filled"
                    margin="normal"
                    label="South African ID Number"
                    InputProps={{ disableUnderline: true }}
                    {...field}
                    error={Boolean(errors.idNumber && touched.idNumber)}
                    helperText={touched.idNumber && errors.idNumber}
                    FormHelperTextProps={{ sx: { color: 'rgba(255,120,120,0.9)' } }}
                    InputLabelProps={{ sx: { color: 'rgba(255,255,255,0.8)' } }}
                    sx={{
                      background: 'rgba(255,255,255,0.03)',
                      borderRadius: 1,
                      '& .MuiInputBase-input': { color: 'rgba(255,255,255,0.95)', fontWeight: 600 },
                      '& .MuiFilledInput-root': { background: 'rgba(255,255,255,0.03)' },
                      '& .MuiFormHelperText-root': { color: 'rgba(255,120,120,0.9)' }
                    }}
                  />
                )}
              </Field>

              <Field name="password">
                {({ field }: any) => (
                  <TextField
                    fullWidth
                    variant="filled"
                    margin="normal"
                    label="Password"
                    type="password"
                    InputProps={{ disableUnderline: true }}
                    {...field}
                    error={Boolean(errors.password && touched.password)}
                    helperText={touched.password && errors.password}
                    FormHelperTextProps={{ sx: { color: 'rgba(255,120,120,0.9)' } }}
                    InputLabelProps={{ sx: { color: 'rgba(255,255,255,0.8)' } }}
                    sx={{
                      background: 'rgba(255,255,255,0.03)',
                      borderRadius: 1,
                      '& .MuiInputBase-input': { color: 'rgba(255,255,255,0.95)', fontWeight: 600 },
                      '& .MuiFilledInput-root': { background: 'rgba(255,255,255,0.03)' },
                      '& .MuiFormHelperText-root': { color: 'rgba(255,120,120,0.9)' }
                    }}
                  />
                )}
              </Field>

              <Box sx={{ mt: 2, display: 'flex', gap: 2 }}>
                <Button type="submit" variant="contained" disabled={isSubmitting} fullWidth>
                  {isSubmitting ? 'Signing in...' : 'Sign in'}
                </Button>
              </Box>

              {/* Registration Link */}
              <Box sx={{ mt: 3, textAlign: 'center' }}>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                  New vehicle owner?
                </Typography>
                <Button
                  variant="outlined"
                  fullWidth
                  onClick={() => router.push('/register')}
                  sx={{
                    color: 'rgba(255,255,255,0.9)',
                    borderColor: 'rgba(255,255,255,0.3)',
                    textTransform: 'none',
                    fontWeight: 600,
                    '&:hover': {
                      borderColor: 'rgba(255,255,255,0.6)',
                      backgroundColor: 'rgba(255,255,255,0.05)'
                    }
                  }}
                >
                  Register Your Vehicle
                </Button>
              </Box>
            </Form>
          )}
        </Formik>
      </Glass>
    </Box>
  )
}
