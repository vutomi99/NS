import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const timeRange = searchParams.get('timeRange') || '6months';
    const locationFilter = searchParams.get('location') || 'all';

    // Calculate date range
    const endDate = new Date();
    let startDate = new Date();
    
    switch (timeRange) {
      case '1month':
        startDate.setMonth(endDate.getMonth() - 1);
        break;
      case '3months':
        startDate.setMonth(endDate.getMonth() - 3);
        break;
      case '6months':
        startDate.setMonth(endDate.getMonth() - 6);
        break;
      case '1year':
        startDate.setFullYear(endDate.getFullYear() - 1);
        break;
      default:
        startDate = new Date('2020-01-01'); // All time
    }

    // Build location filter condition
    let locationCondition = {};
    if (locationFilter !== 'all') {
      switch (locationFilter) {
        case 'cbd':
          locationCondition = { Location: { contains: 'CBD' } };
          break;
        case 'highways':
          locationCondition = { Location: { contains: 'Highway' } };
          break;
        case 'residential':
          locationCondition = { Location: { contains: 'Residential' } };
          break;
        case 'school_zones':
          locationCondition = { Location: { contains: 'School' } };
          break;
      }
    }

    // Fetch violation data
    const violations = await prisma.violations.findMany({
      where: {
        Date: {
          gte: startDate,
          lte: endDate
        },
        ...locationCondition
      },
      include: {
        vehicles: {
          include: {
            users: true
          }
        }
      }
    });

    // Calculate total violations and fines
    const totalViolations = violations.length;
    const totalFines = violations.reduce((sum, v) => sum + Number(v.FineAmount), 0);
    const avgFineAmount = totalViolations > 0 ? Math.round(totalFines / totalViolations) : 0;

    // Calculate violation trends by month
    const violationTrends = [];
    const monthsMap = new Map();

    violations.forEach(violation => {
      const month = violation.Date.toLocaleDateString('en-US', { 
        year: 'numeric', 
        month: 'short' 
      });
      
      if (!monthsMap.has(month)) {
        monthsMap.set(month, { violations: 0, fines: 0 });
      }
      
      const data = monthsMap.get(month);
      data.violations += 1;
      data.fines += Number(violation.FineAmount);
    });

    for (const [month, data] of monthsMap.entries()) {
      violationTrends.push({
        month,
        violations: data.violations,
        fines: data.fines
      });
    }

    // Sort trends by date
    violationTrends.sort((a, b) => new Date(a.month).getTime() - new Date(b.month).getTime());

    // Calculate hotspots (top locations)
    const locationMap = new Map();
    violations.forEach(violation => {
      const location = violation.Location;
      if (!locationMap.has(location)) {
        locationMap.set(location, 0);
      }
      locationMap.set(location, locationMap.get(location) + 1);
    });

    const topLocations = Array.from(locationMap.entries())
      .map(([location, count]) => ({
        location,
        violations: count,
        severity: count > 20 ? 'Critical' : count > 10 ? 'High' : count > 5 ? 'Medium' : 'Low',
        coordinates: null // Could be enhanced with actual coordinates
      }))
      .sort((a, b) => b.violations - a.violations)
      .slice(0, 10);

    // Calculate offense distribution
    const offenseMap = new Map();
    violations.forEach(violation => {
      const offense = violation.OffenceType;
      if (!offenseMap.has(offense)) {
        offenseMap.set(offense, 0);
      }
      offenseMap.set(offense, offenseMap.get(offense) + 1);
    });

    const offenseDistribution = Array.from(offenseMap.entries())
      .map(([offense, count]) => ({
        offense: offense.replace(/_/g, ' '),
        count,
        percentage: Math.round((count / totalViolations) * 100)
      }))
      .sort((a, b) => b.count - a.count);

    // Calculate time patterns (violations by hour)
    const hourMap = new Map();
    for (let i = 0; i < 24; i++) {
      hourMap.set(i, 0);
    }

    violations.forEach(violation => {
      const hour = violation.Date.getHours();
      hourMap.set(hour, hourMap.get(hour) + 1);
    });

    const timePatterns = Array.from(hourMap.entries()).map(([hour, violations]) => ({
      hour: `${hour.toString().padStart(2, '0')}:00`,
      violations
    }));

    // Calculate critical alerts (high-severity locations)
    const criticalAlerts = topLocations.filter(loc => loc.severity === 'Critical').length;

    // Check for additional analytics data
    const existingAnalytics = await prisma.analytics_data.findMany({
      where: {
        TimeframeStart: { gte: startDate },
        TimeframeEnd: { lte: endDate }
      }
    });

    // Create new analytics record if doesn't exist
    if (existingAnalytics.length === 0) {
      try {
        await prisma.analytics_data.create({
          data: {
            DataType: 'Traffic_Hotspot',
            Location: topLocations[0]?.location || 'Unknown',
            TimeframeStart: startDate,
            TimeframeEnd: endDate,
            ViolationCount: totalViolations,
            TotalFines: totalFines,
            OffenseTypes: JSON.stringify(offenseDistribution),
            HotspotCoordinates: null,
            Severity: criticalAlerts > 5 ? 'Critical' : criticalAlerts > 2 ? 'High' : 'Medium'
          }
        });
      } catch (error) {
        console.log('Analytics record creation skipped:', error);
      }
    }

    const analytics = {
      totalViolations,
      totalFines,
      avgFineAmount,
      topLocations,
      violationTrends,
      offenseDistribution,
      timePatterns,
      criticalAlerts
    };

    return NextResponse.json({
      success: true,
      analytics,
      summary: {
        period: timeRange,
        location: locationFilter,
        dataPoints: totalViolations,
        lastUpdated: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('Government analytics error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch analytics data',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  } finally {
    await prisma.$disconnect();
  }
}