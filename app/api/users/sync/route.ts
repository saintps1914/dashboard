import { NextRequest, NextResponse } from 'next/server';
import { ApiUser, syncUsersFromApi } from '@/lib/userStore';

const API_BASE = 'https://services.leadconnectorhq.com';

export async function POST(_request: NextRequest) {
  const token = process.env.LEADCONNECTOR_TOKEN;
  const locationId = process.env.LEADCONNECTOR_LOCATION_ID;
  const apiVersion = process.env.LEADCONNECTOR_API_VERSION ?? '2021-07-28';

  if (!token || !locationId) {
    return NextResponse.json(
      { success: false, error: 'LeadConnector credentials are not configured' },
      { status: 500 },
    );
  }

  try {
    // Try different URL formats based on common API patterns
    const urlVariants = [
      `${API_BASE}/users/?locationId=${encodeURIComponent(locationId)}`, // With trailing slash
      `${API_BASE}/users?locationId=${encodeURIComponent(locationId)}`, // Without trailing slash
      `${API_BASE}/locations/${encodeURIComponent(locationId)}/users`, // Nested resource
      `${API_BASE}/locations/${encodeURIComponent(locationId)}/users/`, // Nested with trailing slash
    ];
    
    let lastError: string | null = null;
    
    // Try each URL variant
    for (const url of urlVariants) {

      console.log(`Trying URL: ${url}`);
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Version: apiVersion,
          'Content-Type': 'application/json',
        },
        cache: 'no-store',
      });

      if (response.ok) {
        const data = (await response.json()) as { users?: ApiUser[] };
        const apiUsers = Array.isArray(data.users) ? data.users : [];
        
        console.log(`Success! Found ${apiUsers.length} users from API`);
        
        const { newUsers } = await syncUsersFromApi(apiUsers);
        return NextResponse.json({
          success: true,
          imported: newUsers.length,
          generatedCredentials: newUsers.map((u) => ({ email: u.email, password: u.password })),
        });
      }
      
      // If not 404, return error immediately (auth issues, etc.)
      if (response.status !== 404) {
        const errorText = await response.text();
        console.error('LeadConnector API error', {
          status: response.status,
          statusText: response.statusText,
          url,
          errorText: errorText.substring(0, 200),
        });
        return NextResponse.json(
          { 
            success: false, 
            error: `LeadConnector API error: ${response.status} ${response.statusText}`,
            details: errorText.substring(0, 200),
          },
          { status: response.status },
        );
      }
      
      // Store error for 404 and try next variant
      const errorText = await response.text();
      lastError = `404: ${errorText.substring(0, 100)}`;
      console.log(`404 for ${url}, trying next variant...`);
    }
    
    // All variants failed
    return NextResponse.json(
      { 
        success: false, 
        error: `LeadConnector API: All endpoint variants returned 404. Last error: ${lastError || 'Not found'}`,
        suggestion: 'Please verify the locationId and API endpoint format in LeadConnector documentation.',
      },
      { status: 404 },
    );
  } catch (error) {
    console.error('User sync error:', error);
    return NextResponse.json({ success: false, error: 'Failed to sync users' }, { status: 500 });
  }
}
