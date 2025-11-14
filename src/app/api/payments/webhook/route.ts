import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { corruptionDetector } from '@/lib/ai-corruption-detector'
import { antiCorruptionEncryption } from '@/lib/anti-corruption-encryption'
import { headers } from 'next/headers'

// POST /api/payments/webhook
export async function POST(request: Request) {
  try {
    const event = await request.json()
    const headersList = await headers()
    
    // In production, validate signature from payment gateway
    const {
      paymentReference,
      violationId,
      amountPaid,
      paymentMethod,
      status,
      userId,
      metadata
    } = event

    // Get client information for audit trail
    const ipAddress = headersList.get('x-forwarded-for') || 
                     headersList.get('x-real-ip') || 
                     'payment-gateway'
    const userAgent = headersList.get('user-agent') || 'payment-webhook'

    // Run AI corruption scan on the payment transaction
    const corruptionScan = await corruptionDetector.scanTransaction({
      userId,
      paymentAmount: amountPaid,
      violationId,
      timestamp: new Date(),
      ipAddress,
      userAgent,
      transactionType: 'payment'
    })

    // Check if payment should be flagged or blocked
    if (corruptionScan.recommendation === 'block') {
      console.warn(`Payment blocked by AI: ${corruptionScan.transactionId}`)
      
      // Log the blocked payment attempt
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: corruptionScan.transactionId,
          ActionType: 'Payment_Verification',
          UserID: userId || null,
          IPAddress: ipAddress,
          UserAgent: userAgent,
          RequestData: JSON.stringify(event),
          ResponseData: JSON.stringify({ 
            status: 'blocked',
            reason: 'AI corruption detection',
            riskScore: corruptionScan.riskScore
          }),
          Severity: 'Critical'
        }
      })

      return NextResponse.json({ 
        error: 'Payment blocked due to security concerns',
        transactionId: corruptionScan.transactionId,
        riskScore: corruptionScan.riskScore
      }, { status: 403 })
    }

    // Process the payment if not blocked
    let payment
    try {
      payment = await prisma.payments.create({
        data: {
          ViolationID: violationId,
          AmountPaid: amountPaid,
          PaymentMethod: paymentMethod || 'Credit_Card',
          PaymentReference: paymentReference,
          Status: status === 'completed' ? 'Completed' : 'Pending'
        }
      })

      // Update violation status if payment is completed
      if (status === 'completed') {
        await prisma.violations.update({
          where: { ViolationID: violationId },
          data: { Status: 'Paid' }
        })
      }

    } catch (dbError) {
      console.error('Database error processing payment:', dbError)
      return NextResponse.json({ 
        error: 'Failed to process payment' 
      }, { status: 500 })
    }

    // If payment is completed and flagged, handle decryption of any associated encrypted data
    if (status === 'completed' && corruptionScan.recommendation === 'flag') {
      try {
        // Check for any encrypted keys associated with this payment/violation
        const encryptedKeys = await prisma.encrypted_keys.findMany({
          where: {
            OR: [
              { PaymentID: payment.PaymentID },
              { ViolationID: violationId }
            ],
            IsDecrypted: false
          }
        })

        // Auto-decrypt keys that require payment verification
        for (const encryptedKey of encryptedKeys) {
          if (encryptedKey.DecryptionRequirements === 'Payment_Verification') {
            const decryptionResult = await antiCorruptionEncryption.verifyPaymentAndDecrypt(
              encryptedKey.TransactionID,
              paymentReference,
              amountPaid
            )

            if (decryptionResult.success) {
              console.log(`Auto-decrypted key ${encryptedKey.TransactionID} after payment verification`)
            }
          }
        }
      } catch (decryptionError) {
        console.error('Error handling post-payment decryption:', decryptionError)
        // Don't fail the payment for decryption errors
      }
    }

    // Log successful payment processing
    await prisma.ai_audit_logs.create({
      data: {
        TransactionID: corruptionScan.transactionId,
        ActionType: 'Payment_Verification',
        UserID: userId || null,
        IPAddress: ipAddress,
        UserAgent: userAgent,
        RequestData: JSON.stringify(event),
        ResponseData: JSON.stringify({ 
          status: 'processed',
          paymentId: payment.PaymentID,
          recommendation: corruptionScan.recommendation,
          riskScore: corruptionScan.riskScore
        }),
        Severity: corruptionScan.recommendation === 'flag' ? 'Medium' : 'Low'
      }
    })

    // Send notification if payment was flagged but allowed
    if (corruptionScan.recommendation === 'flag') {
      try {
        await prisma.notifications.create({
          data: {
            UserID: userId,
            Type: 'System_Update',
            Title: 'Payment Flagged for Review',
            Message: `Your payment has been processed but flagged for security review. Reference: ${paymentReference}`
          }
        })
      } catch (notificationError) {
        console.error('Error sending flagged payment notification:', notificationError)
      }
    }

    return NextResponse.json({ 
      success: true,
      payment: {
        id: payment.PaymentID,
        reference: paymentReference,
        status: payment.Status,
        securityScan: {
          transactionId: corruptionScan.transactionId,
          riskScore: corruptionScan.riskScore,
          recommendation: corruptionScan.recommendation
        }
      }
    }, { status: 200 })

  } catch (error) {
    console.error('Error processing payment webhook:', error)
    
    // Log the error for audit purposes
    try {
      await prisma.ai_audit_logs.create({
        data: {
          TransactionID: 'webhook-error-' + Date.now(),
          ActionType: 'Payment_Verification',
          RequestData: JSON.stringify({ error: error.message }),
          ResponseData: JSON.stringify({ status: 'error' }),
          Severity: 'Critical'
        }
      })
    } catch (logError) {
      console.error('Failed to log webhook error:', logError)
    }

    return NextResponse.json({ 
      error: 'Internal server error' 
    }, { status: 500 })
  }
}
