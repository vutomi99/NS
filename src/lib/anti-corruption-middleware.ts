import { NextRequest, NextResponse } from 'next/server';
import { corruptionDetector } from '@/lib/ai-corruption-detector';

// Middleware to automatically scan high-risk operations for corruption
export async function antiCorruptionMiddleware(
  req: NextRequest, 
  operation: 'payment' | 'violation_recording' | 'fine_modification' | 'user_action' | 'system_access' | 'data_manipulation',
  additionalData: any = {}
) {
  try {
    // Extract user information from request
    const userAgent = req.headers.get('user-agent') || 'unknown';
    const ipAddress = req.headers.get('x-forwarded-for') || 
                     req.headers.get('x-real-ip') || 
                     'unknown';
    
    // Get user session data (you may need to adjust this based on your auth implementation)
    const authHeader = req.headers.get('authorization');
    let userId = additionalData.userId || null;
    
    // If you have session/JWT parsing, extract userId here
    // Example: userId = parseJwtUserId(authHeader)

    // Run AI corruption scan
    const scanResult = await corruptionDetector.scanTransaction({
      userId,
      paymentAmount: additionalData.paymentAmount,
      violationId: additionalData.violationId,
      timestamp: new Date(),
      location: additionalData.location,
      ipAddress,
      userAgent,
      sessionDuration: additionalData.sessionDuration,
      transactionType: operation
    });

    // Handle recommendations
    switch (scanResult.recommendation) {
      case 'block':
        return NextResponse.json({
          error: 'Operation blocked due to security concerns',
          transactionId: scanResult.transactionId,
          riskScore: scanResult.riskScore,
          details: 'This operation has been flagged by our AI security system'
        }, { status: 403 });

      case 'flag':
        // Allow operation but log for review
        console.warn(`Flagged operation: ${scanResult.transactionId} - Risk: ${scanResult.riskScore}`);
        
        // Add security headers to response
        const response = NextResponse.next();
        response.headers.set('X-Security-Scan-Id', scanResult.transactionId);
        response.headers.set('X-Risk-Score', scanResult.riskScore.toString());
        response.headers.set('X-Security-Status', 'flagged');
        
        return { 
          proceed: true, 
          scanResult,
          response 
        };

      case 'allow':
      default:
        // Operation is safe to proceed
        const allowResponse = NextResponse.next();
        allowResponse.headers.set('X-Security-Scan-Id', scanResult.transactionId);
        allowResponse.headers.set('X-Risk-Score', scanResult.riskScore.toString());
        allowResponse.headers.set('X-Security-Status', 'clear');
        
        return { 
          proceed: true, 
          scanResult,
          response: allowResponse 
        };
    }
  } catch (error: unknown) {
    console.error('Error in anti-corruption middleware:', error);
    
    // In case of error, allow operation but log
    console.warn('Anti-corruption scan failed, allowing operation');
    return { 
      proceed: true, 
      scanResult: null,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

// Helper function to integrate with existing API routes
export function withCorruptionProtection(
  handler: (req: NextRequest, context: any) => Promise<NextResponse>,
  operation: 'payment' | 'violation_recording' | 'fine_modification' | 'user_action' | 'system_access' | 'data_manipulation'
) {
  return async (req: NextRequest, context: any) => {
    try {
      // Extract relevant data from request for scanning
      let additionalData = {};
      
      if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
        try {
          const body = await req.json();
          additionalData = {
            userId: body.userId || body.officerId || body.userID,
            paymentAmount: body.amount || body.paymentAmount || body.fineAmount,
            violationId: body.violationId || body.violationID,
            location: body.location,
            sessionDuration: body.sessionDuration
          };
          
          // Restore the body for the actual handler
          req = new NextRequest(req.url, {
            ...req,
            body: JSON.stringify(body)
          });
        } catch (e) {
          // If body parsing fails, continue without additional data
        }
      }

      // Run corruption scan
      const scanResult = await antiCorruptionMiddleware(req, operation, additionalData);
      
      // If blocked, return the blocking response
      if (scanResult instanceof NextResponse) {
        return scanResult;
      }
      
      // If allowed to proceed, call the original handler
      if (scanResult.proceed) {
        const response = await handler(req, context);
        
        // Add security headers to response if scan was successful
        if (scanResult.scanResult) {
          response.headers.set('X-Security-Scan-Id', scanResult.scanResult.transactionId);
          response.headers.set('X-Risk-Score', scanResult.scanResult.riskScore.toString());
          response.headers.set('X-Security-Status', scanResult.scanResult.recommendation);
        }
        
        return response;
      }
      
      // Fallback: allow operation
      return await handler(req, context);
      
    } catch (error) {
      console.error('Error in corruption protection wrapper:', error);
      // If middleware fails, still try to run the original handler
      return await handler(req, context);
    }
  };
}

export default antiCorruptionMiddleware;