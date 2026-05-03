/**
 * CRM Mini API for Cloudflare Workers
 * Parses an embedded XML database and serves it as JSON.
 * Supports filtering by 'status' or 'id' via query parameters.
 */

const CRM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<customers>
  <customer><id>1</id><name>Alice Johnson</name><email>alice.j@example.com</email><company>TechFlow</company><status>Active</status></customer>
  <customer><id>2</id><name>Bob Smith</name><email>bob.smith@example.com</email><company>BuildIt Corp</company><status>Lead</status></customer>
  <customer><id>3</id><name>Charlie Brown</name><email>charlie.b@example.com</email><company>Peanuts Inc</company><status>Inactive</status></customer>
  <customer><id>4</id><name>Diana Prince</name><email>diana.p@themyscira.com</email><company>Amazon Logistics</company><status>Active</status></customer>
  <customer><id>5</id><name>Edward Norton</name><email>ed.norton@fightclub.io</email><company>Paper St Soap Co</company><status>Lead</status></customer>
  <customer><id>6</id><name>Fiona Gallagher</name><email>fiona.g@southside.com</email><company>Patsys Pies</company><status>Active</status></customer>
  <customer><id>7</id><name>George Miller</name><email>g.miller@furyroad.net</email><company>Citadel Resources</company><status>Inactive</status></customer>
  <customer><id>8</id><name>Hannah Abbott</name><email>h.abbott@hogwarts.edu</email><company>Leaky Cauldron</company><status>Active</status></customer>
  <customer><id>9</id><name>Ian Wright</name><email>wrighty@highbury.com</email><company>Gunners Ltd</company><status>Lead</status></customer>
  <customer><id>10</id><name>Jenny Slate</name><email>j.slate@comedy.com</email><company>Marcel Shells</company><status>Active</status></customer>
</customers>`;

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Handle CORS preflight
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }

    // Route: GET /customers or /api/customers
    if (path === "/api/customers" || path === "/customers") {
      try {
        const data = parseXml(CRM_XML);
        
        // 1. Filter by ID (returns single object if found)
        const idFilter = url.searchParams.get("id");
        if (idFilter) {
          const customer = data.find(c => c.id === idFilter);
          if (!customer) {
            return new Response(JSON.stringify({ success: false, error: "Customer not found" }), {
              status: 404,
              headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
            });
          }
          return new Response(JSON.stringify({ success: true, data: customer }), {
            headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
          });
        }

        // 2. Filter by Status (returns array)
        const statusFilter = url.searchParams.get("status");
        const filteredData = statusFilter 
          ? data.filter(c => c.status.toLowerCase() === statusFilter.toLowerCase())
          : data;

        return new Response(JSON.stringify({
          success: true,
          count: filteredData.length,
          data: filteredData
        }), {
          headers: { 
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*" 
          },
        });
      } catch (err) {
        return new Response(JSON.stringify({ success: false, error: "Internal Server Error" }), { 
          status: 500,
          headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
        });
      }
    }

    // Default 404 / Welcome
    return new Response(JSON.stringify({
      message: "CRM API Online",
      endpoints: [
        "/api/customers", 
        "/api/customers?id=1", 
        "/api/customers?status=Active"
      ]
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  },
};

/**
 * Lightweight XML Parser for Cloudflare Workers Environment
 */
function parseXml(xml) {
  const results = [];
  const customerBlockRegex = /<customer>(.*?)<\/customer>/gs;
  let match;

  while ((match = customerBlockRegex.exec(xml)) !== null) {
    const block = match[1];
    results.push({
      id: extractValue(block, "id"),
      name: extractValue(block, "name"),
      email: extractValue(block, "email"),
      company: extractValue(block, "company"),
      status: extractValue(block, "status"),
    });
  }
  return results;
}

function extractValue(block, tag) {
  const match = block.match(new RegExp(`<${tag}>(.*?)<\/${tag}>`));
  return match ? match[1] : null;
}
