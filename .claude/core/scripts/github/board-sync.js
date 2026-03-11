'use strict';
// @owner mais_back_master
// @module board-sync
// @domain github
/**
 * board-sync.js -- MAIS+ GitHub Projects V2 Board Sync.
 *
 * GraphQL-based integration with GitHub Projects V2 API.
 * Uses Node.js built-in `https` (NOT githubRequest which targets REST).
 *
 * Kill switch: MAIS_GITHUB_AGENTS_DISABLED blocks all mutations.
 * AP-BACK-002: GraphQL requests have 15s timeout.
 * SEC-TOKEN-001: token never logged.
 */

const https = require('https');
const { getToken } = require('./github-client');
const safetyGuard = require('./safety-guard');

// ============================================================
// CONSTANTS
// ============================================================

const GRAPHQL_ENDPOINT = 'api.github.com';
const GRAPHQL_PATH = '/graphql';
const GRAPHQL_TIMEOUT_MS = 15000;

// ============================================================
// GRAPHQL TRANSPORT
// ============================================================

/**
 * Execute a GraphQL query or mutation against the GitHub API.
 *
 * @param {string} query     - GraphQL query/mutation string
 * @param {object} variables - GraphQL variables
 * @returns {Promise<{data: object, errors: Array|undefined}>}
 */
function graphqlRequest(query, variables) {
  return new Promise(function (resolve, reject) {
    const token = getToken();
    if (!token) {
      return reject(new Error(
        'No GitHub token found. Check settings.local.json secrets.github_token'
      ));
    }

    const bodyStr = JSON.stringify({ query: query, variables: variables || {} });

    const options = {
      hostname: GRAPHQL_ENDPOINT,
      path: GRAPHQL_PATH,
      method: 'POST',
      headers: {
        'Authorization': 'Bearer ' + token,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(bodyStr),
        'User-Agent': 'MAIS-GitHub-Helper'
      }
    };

    const req = https.request(options, function (res) {
      let raw = '';
      res.on('data', function (chunk) { raw += chunk; });
      res.on('end', function () {
        if (res.statusCode >= 400) {
          return reject(new Error('GraphQL HTTP error: ' + res.statusCode + ' - ' + raw));
        }
        try {
          const parsed = JSON.parse(raw);
          resolve(parsed);
        } catch (e) {
          reject(new Error('GraphQL response parse error: ' + e.message));
        }
      });
    });

    req.setTimeout(GRAPHQL_TIMEOUT_MS, function () {
      req.destroy();
      reject(new Error('GraphQL timeout'));
    });

    req.on('error', reject);
    req.write(bodyStr);
    req.end();
  });
}

// ============================================================
// PROJECTS V2 QUERIES
// ============================================================

/**
 * List all ProjectsV2 for an organization owner.
 *
 * @param {string} owner - GitHub organization login
 * @returns {Promise<{projects: Array<{id, title, number, url}>}>}
 */
async function listProjects(owner) {
  const query = `
    query($login: String!) {
      organization(login: $login) {
        projectsV2(first: 20) {
          nodes {
            id
            title
            number
            url
          }
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { login: owner });

  const nodes = (
    result.data &&
    result.data.organization &&
    result.data.organization.projectsV2 &&
    result.data.organization.projectsV2.nodes
  ) ? result.data.organization.projectsV2.nodes : [];

  return { projects: nodes };
}

// ============================================================
// PROJECTS V2 MUTATIONS
// ============================================================

/**
 * Add an issue or PR to a ProjectsV2 board.
 *
 * @param {string} projectId  - Global Node ID of the project
 * @param {string} contentId  - Global Node ID of the issue/PR
 * @returns {Promise<{itemId: string}>}
 */
async function addItemToProject(projectId, contentId) {
  const mutation = `
    mutation($projectId: ID!, $contentId: ID!) {
      addProjectV2ItemById(input: { projectId: $projectId, contentId: $contentId }) {
        item {
          id
        }
      }
    }
  `;

  const result = await graphqlRequest(mutation, {
    projectId: projectId,
    contentId: contentId
  });

  const itemId = (
    result.data &&
    result.data.addProjectV2ItemById &&
    result.data.addProjectV2ItemById.item &&
    result.data.addProjectV2ItemById.item.id
  ) ? result.data.addProjectV2ItemById.item.id : null;

  return { itemId: itemId };
}

/**
 * Update a single-select or text field on a project item.
 *
 * @param {string} projectId - Global Node ID of the project
 * @param {string} itemId    - Global Node ID of the project item
 * @param {string} fieldId   - Global Node ID of the field
 * @param {*}      value     - New field value (string for text, singleSelectOptionId, etc.)
 * @returns {Promise<{success: boolean}>}
 */
async function updateItemField(projectId, itemId, fieldId, value) {
  const mutation = `
    mutation($projectId: ID!, $itemId: ID!, $fieldId: ID!, $value: ProjectV2FieldValue!) {
      updateProjectV2ItemFieldValue(input: {
        projectId: $projectId,
        itemId: $itemId,
        fieldId: $fieldId,
        value: $value
      }) {
        projectV2Item {
          id
        }
      }
    }
  `;

  const result = await graphqlRequest(mutation, {
    projectId: projectId,
    itemId: itemId,
    fieldId: fieldId,
    value: value
  });

  const success = !!(
    result.data &&
    result.data.updateProjectV2ItemFieldValue &&
    result.data.updateProjectV2ItemFieldValue.projectV2Item
  );

  return { success: success };
}

// ============================================================
// HIGH-LEVEL ORCHESTRATION
// ============================================================

/**
 * Sync an issue to a specific project board by project number.
 *
 * Kill switch check applied before any mutation.
 *
 * @param {string} owner          - GitHub organization login
 * @param {string} issueNodeId    - Global Node ID of the issue
 * @param {number} projectNumber  - Numeric project number (not ID)
 * @returns {Promise<{added: boolean, itemId?: string, blocked?: boolean}>}
 */
async function syncIssueToBoard(owner, issueNodeId, projectNumber) {
  if (safetyGuard.isKillSwitchActive()) {
    return { blocked: true };
  }

  const { projects } = await listProjects(owner);

  const project = projects.find(function (p) {
    return p.number === projectNumber;
  });

  if (!project) {
    return { added: false };
  }

  const { itemId } = await addItemToProject(project.id, issueNodeId);

  return {
    added: itemId !== null,
    itemId: itemId || undefined
  };
}

// ============================================================
// EXPORTS
// ============================================================

module.exports = {
  graphqlRequest,
  listProjects,
  addItemToProject,
  updateItemField,
  syncIssueToBoard
};
