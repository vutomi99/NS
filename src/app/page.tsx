'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Box, CircularProgress, Typography } from '@mui/material'

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    // Redirect to login page immediately
    router.push('/login')
  }, [router])

  return (
    <Box 
      sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        alignItems: 'center', 
        justifyContent: 'center', 
        minHeight: '100vh',
        gap: 2
      }}
    >
      <CircularProgress />
      <Typography variant="body1">Redirecting to login...</Typography>
    </Box>
  )
}

