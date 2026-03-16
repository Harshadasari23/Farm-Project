import axios from 'axios';

const GOV_API_KEY = "579b464db66ec23bdd0000012731c91500114dfc4ad8ee9b6dcc64e0";
const API_URL = "https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070";

async function test() {
  try {
    console.log("Fetching government market prices with provided key...");
    const response = await axios.get(API_URL, {
      params: {
        'api-key': GOV_API_KEY,
        format: 'json',
        limit: 10, 
      }
    });
    console.log("Success! Received records:", response.data.records?.length || 0);
    console.dir(response.data.records?.[0] || response.data);
  } catch (error: any) {
    console.error("Failed:", error.message);
    if (error.response) {
      console.error("Response data:", error.response.data);
    }
  }
}
test();
