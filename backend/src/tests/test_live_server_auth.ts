async function run() {
  console.log("Fetching active reports from live server...");
  try {
    const reportListRes = await fetch("http://localhost:4000/api/v1/admin/reports", {
      method: "GET",
      headers: {
        "Authorization": "Bearer mock-token-recruiter"
      }
    });
    
    console.log("Reports list status:", reportListRes.status);
    const reportListData = await reportListRes.json() as any;
    const reports = reportListData.reports || [];
    
    if (reports.length === 0) {
      console.log("No reports found on the live server!");
      process.exit(0);
    }
    
    const sessionId = reports[0].sessionId;
    console.log(`Found live sessionId: ${sessionId}. Sending POST to email endpoint...`);
    
    const res = await fetch("http://localhost:4000/api/v1/report/email", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer mock-token"
      },
      body: JSON.stringify({
        sessionId,
        email: "praveenkumaranmk.cse2024@citchennai.net"
      })
    });
    
    console.log("Email API Response Status:", res.status);
    const json = await res.json().catch(() => ({}));
    console.log("Email API Response JSON:", JSON.stringify(json, null, 2));
  } catch (err: any) {
    console.error("Test failed:", err.message);
  }
  process.exit(0);
}

run();
