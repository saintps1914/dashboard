import { NextRequest, NextResponse } from 'next/server';
import { getSessionUserFromCookie } from '@/lib/auth';
import {
  getManagerTasksData,
  getSpecialistTasksData,
  getSpecialistTotals,
  initializeCache,
} from '@/lib/tasksCache';
import { EMPLOYEE_MAP } from '@/lib/excelParser';

export async function GET(request: NextRequest) {
  try {
    // Initialize cache on first request
    await initializeCache();

    const searchParams = request.nextUrl.searchParams;
    const type = searchParams.get('type'); // 'manager' | 'specialist'
    const filter = searchParams.get('filter') as 'all' | 'overdue' | 'dueToday' | 'totals' | null;

    if (type === 'manager') {
      const data = await getManagerTasksData();
      return NextResponse.json({ success: true, data });
    }

    if (type === 'specialist') {
      const cookieHeader = request.headers.get('cookie');
      const sessionUser = getSessionUserFromCookie(cookieHeader);
      if (!sessionUser) {
        return NextResponse.json(
          { success: false, error: 'Not authenticated' },
          { status: 401 }
        );
      }

      const employeeName = sessionUser.name;
      
      // Check if user name matches any employee in the map
      const employeeId = Object.entries(EMPLOYEE_MAP).find(
        ([_, name]) => name === employeeName
      )?.[0];

      if (!employeeId) {
        return NextResponse.json({
          success: true,
          error: 'No tasks mapping for this user',
          data: null,
        });
      }

      if (filter === 'totals' || !filter) {
        const totals = await getSpecialistTotals(employeeName);
        return NextResponse.json({ success: true, data: totals, type: 'totals' });
      }

      const tasks = await getSpecialistTasksData(employeeName, filter);
      return NextResponse.json({ success: true, data: tasks, type: 'tasks' });
    }

    return NextResponse.json(
      { success: false, error: 'Invalid type parameter' },
      { status: 400 }
    );
  } catch (error: any) {
    console.error('Get tasks data error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to get tasks data' },
      { status: 500 }
    );
  }
}

