'use strict';
// 5 escenarios de benchmark
module.exports = {
  SCENARIOS: [
    {
      id: 'memory_search',
      name: 'Memory Search',
      description: 'Find entries about error handling',
      query: 'error handling',
      // SIN MCP: requiere Glob + Read + parse = 3 tool calls
      without_mcp_tool_calls: 3,
      // CON MCP: 1 tool call (mais_memory_search)
      with_mcp_tool_call: { name: 'mais_memory_search', arguments: { query: 'error handling', limit: 5 } }
    },
    {
      id: 'health_check',
      name: 'Framework Health Check',
      description: 'Check framework health',
      // SIN MCP: Bash call + parse output = 2 tool calls
      without_mcp_tool_calls: 2,
      with_mcp_tool_call: { name: 'mais_health_check', arguments: {} }
    },
    {
      id: 'context_search',
      name: 'Context Module Search',
      description: 'Search cascade context for memory modules',
      query: 'memory',
      // SIN MCP: Grep + Read + filter = 3 tool calls
      without_mcp_tool_calls: 3,
      with_mcp_tool_call: { name: 'mais_context_search', arguments: { query: 'memory', limit: 5 } }
    },
    {
      id: 'state_cycle',
      name: 'State Read/Write Cycle',
      description: 'Register, update and read command state',
      // SIN MCP: Read + Write = 2 tool calls
      without_mcp_tool_calls: 2,
      with_mcp_tool_call: { name: 'mais_state_sync', arguments: { operation: 'list' } }
    },
    {
      id: 'agent_query',
      name: 'Agent Domain Query',
      description: 'Query agents for backend domain',
      // SIN MCP: Read agents.json + parse + filter = 3 tool calls
      without_mcp_tool_calls: 3,
      with_mcp_tool_call: { name: 'mais_agent_lookup', arguments: { operation: 'query', domain: 'backend' } }
    }
  ]
};
