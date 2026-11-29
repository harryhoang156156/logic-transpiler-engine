import { describe, it, expect, beforeAll } from 'vitest';
import { ASTNodeSchema, ASTNode, ModuleContainer } from '../src/schemas.js';
import { emitTypeScript, GLOBAL_TS_HEADER } from '../src/compiler/ts_emitter.js';
import { verifyTypeScriptCode, VerificationResult } from '../src/verification/compiler_guard.js';

describe('All AST Nodes Emission & Compilation Smoke Test', () => {
  let fullAst: ModuleContainer;
  let emittedCode: string;
  let verificationResult: VerificationResult;

  beforeAll(async () => {
    // Build a comprehensive AST fixture covering all 17 node types
    // Variables must be declared before use via ExpressionBlock statements
    const variableDeclarations: ASTNode[] = [
      // Connection variable for Solana nodes
      {
        id: 'node_1',
        type: 'ExpressionBlock',
        codeSnippet: 'const connection = new Connection(process.env.RPC_URL!, "confirmed");',
      },
      // Wallet keypair variable
      {
        id: 'node_2',
        type: 'ExpressionBlock',
        codeSnippet: 'const walletKeypair = Keypair.fromSecretKey(bs58.decode(process.env.PRIVATE_KEY!));',
      },
      // SQLite database variable
      {
        id: 'node_3',
        type: 'ExpressionBlock',
        codeSnippet: 'const db = new Database("engine.db");',
      },
      // Redis client variable
      {
        id: 'node_4',
        type: 'ExpressionBlock',
        codeSnippet: 'const redis = new Redis(process.env.REDIS_URL!);',
      },
      // Transaction variable for simulation
      {
        id: 'node_5',
        type: 'ExpressionBlock',
        codeSnippet: 'const transaction = new Transaction();',
      },
      // Signature variable
      {
        id: 'node_6',
        type: 'ExpressionBlock',
        codeSnippet: 'let sig: string | undefined;',
      },
      // Slot variable
      {
        id: 'node_7',
        type: 'ExpressionBlock',
        codeSnippet: 'let slot: number | undefined;',
      },
      // Encoded/decoded variables
      {
        id: 'node_8',
        type: 'ExpressionBlock',
        codeSnippet: 'let encoded: string | undefined;',
      },
      {
        id: 'node_9',
        type: 'ExpressionBlock',
        codeSnippet: 'let decoded: Uint8Array | undefined;',
      },
      // File path variable
      {
        id: 'node_10',
        type: 'ExpressionBlock',
        codeSnippet: 'const filePath = "logs.txt";',
      },
      // Queue key variable
      {
        id: 'node_11',
        type: 'ExpressionBlock',
        codeSnippet: 'const queueKey = "trading:queue";',
      },
      // Payload variable
      {
        id: 'node_12',
        type: 'ExpressionBlock',
        codeSnippet: 'const payload = JSON.stringify({ action: "buy", amount: 1.5 });',
      },
      // Result variable for Redis pop
      {
        id: 'node_13',
        type: 'ExpressionBlock',
        codeSnippet: 'let result: string | null = null;',
      },
      // Account info param for PumpFun listener
      {
        id: 'node_14',
        type: 'ExpressionBlock',
        codeSnippet: 'const accountInfoParamName = "accountInfo";',
      },
    ];

    // All 17 node type instances
    const allNodes: ASTNode[] = [
      ...variableDeclarations,

      // 1. Solana_EstablishConnection
      {
        id: 'node_15',
        type: 'Solana_EstablishConnection',
        connectionVarName: 'connection',
        rpcEnvVar: 'RPC_URL',
        commitment: 'confirmed',
      },

      // 2. Solana_ParseWallet
      {
        id: 'node_16',
        type: 'Solana_ParseWallet',
        keypairVarName: 'walletKeypair',
        privateKeyEnvVar: 'PRIVATE_KEY',
      },

      // 3. Solana_ListenPumpFun (with callback body)
      {
        id: 'node_17',
        type: 'Solana_ListenPumpFun',
        connectionVarName: 'connection',
        programAddress: '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P',
        accountInfoParamName: 'accountInfo',
        callbackBody: [
          {
            id: 'node_18',
            type: 'ExpressionBlock',
            codeSnippet: 'console.log("PumpFun account update received");',
          },
        ],
      },

      // 4. Solana_SimulatePayload
      {
        id: 'node_19',
        type: 'Solana_SimulatePayload',
        connectionVarName: 'connection',
        transactionVarName: 'transaction',
        throwOnError: true,
      },

      // 5. File_AppendLog
      {
        id: 'node_20',
        type: 'File_AppendLog',
        filePath: 'logs.txt',
        messageExpression: '`[${new Date().toISOString()}] Trade executed: ${sig}`',
      },

      // 6. Sqlite_InitDatabase
      {
        id: 'node_21',
        type: 'Sqlite_InitDatabase',
        dbVarName: 'db',
        dbFilePath: 'engine.db',
      },

      // 7. Sqlite_ExecuteWrite
      {
        id: 'node_22',
        type: 'Sqlite_ExecuteWrite',
        dbVarName: 'db',
        sqlQuery: 'INSERT INTO trades (signature, amount, timestamp) VALUES (?, ?, ?)',
        paramsArrayExpression: '[sig, "1.5", Date.now()]',
      },

      // 8. Sqlite_QueryRead (mode: all)
      {
        id: 'node_23',
        type: 'Sqlite_QueryRead',
        dbVarName: 'db',
        resultVarName: 'allTrades',
        readMode: 'all',
        sqlQuery: 'SELECT * FROM trades WHERE amount > ?',
        paramsArrayExpression: '[1.0]',
      },

      // 9. Sqlite_QueryRead (mode: get)
      {
        id: 'node_24',
        type: 'Sqlite_QueryRead',
        dbVarName: 'db',
        resultVarName: 'latestTrade',
        readMode: 'get',
        sqlQuery: 'SELECT * FROM trades ORDER BY timestamp DESC LIMIT 1',
        paramsArrayExpression: '[]',
      },

      // 10. Redis_InitClient
      {
        id: 'node_25',
        type: 'Redis_InitClient',
        redisVarName: 'redis',
        redisUrlEnvVar: 'REDIS_URL',
      },

      // 11. Redis_QueuePush
      {
        id: 'node_26',
        type: 'Redis_QueuePush',
        redisVarName: 'redis',
        queueKey: 'trading:queue',
        payloadExpression: 'payload',
      },

      // 12. Redis_QueueBlockingPop
      {
        id: 'node_27',
        type: 'Redis_QueueBlockingPop',
        redisVarName: 'redis',
        queueKey: 'trading:queue',
        resultVarName: 'result',
        timeoutSeconds: 5,
      },

      // 13. ExpressionBlock (standalone statement)
      {
        id: 'node_28',
        type: 'ExpressionBlock',
        codeSnippet: 'console.log("All black box nodes executed");',
      },

      // 14. TryCatchGuardian wrapping some operations
      {
        id: 'node_29',
        type: 'TryCatchGuardian',
        tryBranch: [
          {
            id: 'node_30',
            type: 'ExpressionBlock',
            codeSnippet: 'console.log("Inside try block");',
          },
        ],
        catchBranch: [
          {
            id: 'node_31',
            type: 'ExpressionBlock',
            codeSnippet: 'console.error("Caught error:", error);',
          },
        ],
        errorVariableName: 'error',
      },

      // 15. ConditionalBranch
      {
        id: 'node_32',
        type: 'ConditionalBranch',
        conditionExpression: 'sig !== undefined',
        trueBranch: [
          {
            id: 'node_33',
            type: 'ExpressionBlock',
            codeSnippet: 'console.log("Transaction signed:", sig);',
          },
        ],
        falseBranch: [
          {
            id: 'node_34',
            type: 'ExpressionBlock',
            codeSnippet: 'console.log("Transaction not yet signed");',
          },
        ],
      },

      // 16. LoopInterval (while loop)
      {
        id: 'node_35',
        type: 'LoopInterval',
        loopType: 'while',
        loopHeader: 'slot === undefined',
        body: [
          {
            id: 'node_36',
            type: 'ExpressionBlock',
            codeSnippet: 'slot = await connection.getSlot();',
          },
          {
            id: 'node_37',
            type: 'ExpressionBlock',
            codeSnippet: 'await new Promise(r => setTimeout(r, 1000));',
          },
        ],
      },

      // 17. LoopInterval (forOf loop) - using a dummy array
      {
        id: 'node_38',
        type: 'LoopInterval',
        loopType: 'forOf',
        loopHeader: 'const trade of []',
        body: [
          {
            id: 'node_39',
            type: 'ExpressionBlock',
            codeSnippet: 'console.log("Processing trade:", trade);',
          },
        ],
      },

      // 18. LoopInterval (setInterval)
      {
        id: 'node_40',
        type: 'LoopInterval',
        loopType: 'setInterval',
        loopHeader: '() => { console.log("Heartbeat"); }',
        body: [
          {
            id: 'node_41',
            type: 'ExpressionBlock',
            codeSnippet: '// Interval callback body',
          },
        ],
      },
    ];

    // Wrap everything in an AsyncFunctionBlock inside a ModuleContainer
    const mainFunction: AsyncFunctionBlock = {
      id: 'node_main_fn',
      type: 'AsyncFunctionBlock',
      functionName: 'main',
      parameters: [],
      returnType: 'Promise<void>',
      isExported: true,
      body: allNodes,
    };

    fullAst = {
      id: 'node_root',
      type: 'ModuleContainer',
      moduleName: 'all_nodes_test',
      exports: ['main'],
      children: [mainFunction],
    };

    // Validate the AST against the schema
    ASTNodeSchema.parse(fullAst);

    // Emit TypeScript
    emittedCode = emitTypeScript(fullAst, 0, true);

    // Verify compilation
    verificationResult = await verifyTypeScriptCode(emittedCode, process.cwd());
  });

  it('should validate the comprehensive AST against ASTNodeSchema', () => {
    expect(() => ASTNodeSchema.parse(fullAst)).not.toThrow();
  });

  it('should emit TypeScript code containing all expected imports', () => {
    expect(emittedCode).toContain(GLOBAL_TS_HEADER.trim());
    expect(emittedCode).toContain("import { Connection, Keypair, Transaction } from '@solana/web3.js';");
    expect(emittedCode).toContain("import bs58 from 'bs58';");
    expect(emittedCode).toContain("import { Database } from 'better-sqlite3';");
    expect(emittedCode).toContain("import Redis from 'ioredis';");
    expect(emittedCode).toContain("import { appendFile } from 'fs/promises';");
    expect(emittedCode).toContain("import 'dotenv/config';");
  });

  it('should emit TypeScript code containing all 17 node type constructs', () => {
    // Solana_EstablishConnection
    expect(emittedCode).toContain('new Connection(process.env.RPC_URL!, "confirmed")');

    // Solana_ParseWallet
    expect(emittedCode).toContain('Keypair.fromSecretKey(bs58.decode(process.env.PRIVATE_KEY!))');

    // Solana_ListenPumpFun
    expect(emittedCode).toContain('connection.onLogs(');
    expect(emittedCode).toContain('6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P');
    expect(emittedCode).toContain('console.log("PumpFun account update received");');

    // Solana_SimulatePayload
    expect(emittedCode).toContain('await connection.simulateTransaction(transaction)');
    expect(emittedCode).toContain('throwOnError: true');

    // File_AppendLog
    expect(emittedCode).toContain('await appendFile(');
    expect(emittedCode).toContain('logs.txt');

    // Sqlite_InitDatabase
    expect(emittedCode).toContain('new Database("engine.db")');

    // Sqlite_ExecuteWrite
    expect(emittedCode).toContain('db.prepare(');
    expect(emittedCode).toContain('INSERT INTO trades');
    expect(emittedCode).toContain('.run(');

    // Sqlite_QueryRead (all)
    expect(emittedCode).toContain('db.prepare(');
    expect(emittedCode).toContain('SELECT * FROM trades WHERE amount > ?');
    expect(emittedCode).toContain('.all(');

    // Sqlite_QueryRead (get)
    expect(emittedCode).toContain('.get(');

    // Redis_InitClient
    expect(emittedCode).toContain('new Redis(process.env.REDIS_URL!)');

    // Redis_QueuePush
    expect(emittedCode).toContain('await redis.lpush(');
    expect(emittedCode).toContain('trading:queue');

    // Redis_QueueBlockingPop
    expect(emittedCode).toContain('await redis.brpop(');
    expect(emittedCode).toContain('timeoutSeconds: 5');

    // ExpressionBlock
    expect(emittedCode).toContain('console.log("All black box nodes executed");');

    // TryCatchGuardian
    expect(emittedCode).toContain('try {');
    expect(emittedCode).toContain('console.log("Inside try block");');
    expect(emittedCode).toContain('} catch (error) {');
    expect(emittedCode).toContain('console.error("Caught error:", error);');

    // ConditionalBranch
    expect(emittedCode).toContain('if (sig !== undefined) {');
    expect(emittedCode).toContain('console.log("Transaction signed:", sig);');
    expect(emittedCode).toContain('} else {');
    expect(emittedCode).toContain('console.log("Transaction not yet signed");');

    // LoopInterval (while)
    expect(emittedCode).toContain('while (slot === undefined) {');
    expect(emittedCode).toContain('slot = await connection.getSlot();');

    // LoopInterval (forOf)
    expect(emittedCode).toContain('for (const trade of []) {');
    expect(emittedCode).toContain('console.log("Processing trade:", trade);');

    // LoopInterval (setInterval)
    expect(emittedCode).toContain('setInterval(');
    expect(emittedCode).toContain('console.log("Heartbeat");');
  });

  it('should pass TypeScript compilation with zero diagnostics', async () => {
    expect(verificationResult.success).toBe(true);
    expect(verificationResult.errors).toHaveLength(0);
    if (!verificationResult.success) {
      console.error('TypeScript compilation errors:', verificationResult.errors);
    }
  });

  it('should emit a valid async main function', () => {
    expect(emittedCode).toContain('export async function main(): Promise<void> {');
    expect(emittedCode).toContain('await main();');
  });
});
