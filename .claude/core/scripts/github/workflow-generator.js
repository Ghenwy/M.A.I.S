'use strict';
// @owner mais_back_master
// @module workflow-generator
// @domain github
/**
 * workflow-generator.js
 * GC-09 + MR-12: Detect project stack and generate GitHub Actions YAML templates.
 * Node.js built-ins only. CCN <= 10 per function. ASCII 7-bit output.
 */

const fs   = require('fs');
const path = require('path');

// ============================================
// STACK MARKERS
// ============================================

const STACK_MARKERS = [
  { marker: 'package.json',     stack: 'nodejs'  },
  { marker: 'requirements.txt', stack: 'python'  },
  { marker: 'setup.py',         stack: 'python'  },
  { marker: 'pyproject.toml',   stack: 'python'  },
  { marker: 'pom.xml',          stack: 'java'    },
  { marker: 'build.gradle',     stack: 'java'    },
  { marker: 'go.mod',           stack: 'go'      },
  { marker: 'Dockerfile',       stack: 'docker'  }
];

// ============================================
// TEMPLATES
// ============================================

const TEMPLATES = {
  nodejs_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm test
      - run: npm run lint --if-present
`,

  python_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: pip install -r requirements.txt
      - run: pytest --tb=short
`,

  java_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          java-version: '17'
          distribution: 'temurin'
      - run: mvn test --no-transfer-progress
`,

  go_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-go@v5
        with:
          go-version: '1.21'
      - run: go test ./...
      - run: go vet ./...
`,

  docker_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build Docker image
        run: docker build -t app:test .
      - name: Verify image
        run: docker run --rm app:test echo "Build OK"
`,

  unknown_ci: `name: CI
on:
  push:
    branches: [master, main, develop]
  pull_request:
    branches: [master, main]
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build and test
        run: echo "Add your build and test commands here"
`,

  nodejs_release: `name: Release
on:
  push:
    tags:
      - 'v*.*.*'
jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run build --if-present
      - name: Create GitHub Release
        uses: softprops/action-gh-release@v1
        with:
          generate_release_notes: true
`,

  unknown_release: `name: Release
on:
  push:
    tags:
      - 'v*.*.*'
jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: Create GitHub Release
        uses: softprops/action-gh-release@v1
        with:
          generate_release_notes: true
`,

  unknown_security: `name: Security
on:
  schedule:
    - cron: '0 6 * * 1'
  push:
    branches: [master, main]
  pull_request:
    branches: [master, main]
jobs:
  dependency-review:
    runs-on: ubuntu-latest
    if: github.event_name == 'pull_request'
    steps:
      - uses: actions/checkout@v4
      - uses: actions/dependency-review-action@v4
  secret-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - name: Detect secrets
        uses: trufflesecurity/trufflehog@main
        with:
          extra_args: --only-verified
`
};

// ============================================
// STACK DETECTION
// ============================================

/**
 * Detect project stack from filesystem markers.
 * Priority order: explicit markers listed top-to-bottom.
 * Returns one of: 'nodejs' | 'python' | 'java' | 'go' | 'docker' | 'unknown'
 *
 * @param {string} projectRoot - Absolute path to project root
 * @returns {string} Stack identifier
 */
function detectStack(projectRoot) {
  for (const { marker, stack } of STACK_MARKERS) {
    if (fs.existsSync(path.join(projectRoot, marker))) {
      return stack;
    }
  }
  return 'unknown';
}

// ============================================
// TEMPLATE RENDERING
// ============================================

/**
 * Render a GitHub Actions workflow template.
 * Resolves specific stack+type key, falls back to unknown_type, then unknown_ci.
 *
 * @param {string} stack - 'nodejs' | 'python' | 'java' | 'go' | 'docker' | 'unknown'
 * @param {string} type  - 'ci' | 'release' | 'security'
 * @returns {string} YAML content
 */
function renderTemplate(stack, type) {
  const key     = `${stack}_${type}`;
  const fallback = `unknown_${type}`;
  return TEMPLATES[key] || TEMPLATES[fallback] || TEMPLATES.unknown_ci;
}

// ============================================
// MR-12: REUSABLE WORKFLOW TEMPLATES
// ============================================

/**
 * Reusable workflow templates keyed by stack.
 * Uses workflow_call trigger with inputs section.
 */
const REUSABLE_TEMPLATES = {
  nodejs: `name: Reusable CI (Node.js)
on:
  workflow_call:
    inputs:
      node-version:
        type: string
        default: '20'
        description: Node.js version to use
      run-lint:
        type: boolean
        default: true
        description: Whether to run lint step
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: \${{ inputs.node-version }}
          cache: 'npm'
      - run: npm ci
      - run: npm test
      - if: inputs.run-lint
        run: npm run lint --if-present
`,
  python: `name: Reusable CI (Python)
on:
  workflow_call:
    inputs:
      python-version:
        type: string
        default: '3.11'
        description: Python version to use
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: \${{ inputs.python-version }}
      - run: pip install -r requirements.txt
      - run: pytest --tb=short
`,
  unknown: `name: Reusable CI
on:
  workflow_call:
    inputs:
      run-command:
        type: string
        default: 'echo "Add your build command"'
        description: Build and test command to execute
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Build and test
        run: \${{ inputs.run-command }}
`
};

/**
 * Generate a reusable workflow (workflow_call trigger) for a given stack.
 * MR-12: --reusable flag support.
 *
 * @param {string} stack - 'nodejs' | 'python' | 'unknown'
 * @returns {string} Reusable workflow YAML content
 */
function generateReusableWorkflow(stack) {
  return REUSABLE_TEMPLATES[stack] || REUSABLE_TEMPLATES.unknown;
}

// ============================================
// EXPORTS
// ============================================

module.exports = { detectStack, renderTemplate, generateReusableWorkflow, TEMPLATES, REUSABLE_TEMPLATES };
