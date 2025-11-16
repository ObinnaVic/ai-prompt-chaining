/**
 * Main function that executes the prompt chain sequentially
 * @param {string} customerQuery - The customer's free-text query
 * @returns {Promise<Array>} Array of 5 intermediate outputs from each stage
 */

const GPT_KEY = process.env.MY_KEY;

async function runPromptChain(customerQuery) {
  const intermediateOutputs = [];

  try {
    // Stage 1: Interpret Intent
    const intent = await interpretIntent(customerQuery);
    intermediateOutputs.push({
      stage: 1,
      name: "Intent Interpretation",
      output: intent,
    });

    // Stage 2: Map to Categories
    const categories = await mapToCategories(customerQuery, intent);
    intermediateOutputs.push({
      stage: 2,
      name: "Category Mapping",
      output: categories,
    });

    // Stage 3: Choose Best Category
    const bestCategory = await chooseBestCategory(
      customerQuery,
      intent,
      categories
    );
    intermediateOutputs.push({
      stage: 3,
      name: "Category Selection",
      output: bestCategory,
    });

    // Stage 4: Extract Details
    const details = await extractDetails(customerQuery, bestCategory);
    intermediateOutputs.push({
      stage: 4,
      name: "Detail Extraction",
      output: details,
    });

    // Stage 5: Generate Response
    const response = await generateResponse(
      customerQuery,
      bestCategory,
      details
    );
    intermediateOutputs.push({
      stage: 5,
      name: "Response Generation",
      output: response,
    });

    return intermediateOutputs;
  } catch (error) {
    console.error("Error in prompt chain:", error);
    throw error;
  }
}

async function interpretIntent(customerQuery) {
  const prompt = `You are a customer service analyst for a bank. Your task is to interpret the customer's intent from their query.

Customer Query: "${customerQuery}"

Analyze this query and provide:
1. The primary intent (what the customer wants to accomplish)
2. The emotional tone (neutral, frustrated, urgent, curious, etc.)
3. Key phrases or keywords that reveal the intent

Format your response as JSON:
{
  "primary_intent": "brief description",
  "emotional_tone": "tone description",
  "key_phrases": ["phrase1", "phrase2"]
}

Respond only with the JSON object, no other text.`;
  
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${GPT_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    }),
  });

  const data = await response.json();
  const text = data["choices"][0]["message"]["content"];
  return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
}

async function mapToCategories(customerQuery, intent) {
  const prompt = `You are a customer service categorization system for a bank. Based on the customer query and interpreted intent, suggest possible categories.

Customer Query: "${customerQuery}"

Interpreted Intent: ${JSON.stringify(intent)}

Available Categories:
- Account Opening
- Billing Issue
- Account Access
- Transaction Inquiry
- Card Services
- Account Statement
- Loan Inquiry
- General Information

Task: Suggest 1-3 categories that might apply to this query, ranked by relevance. For each category, provide a confidence score (0-100) and a brief reason.

Format your response as JSON:
{
  "suggested_categories": [
    {
      "category": "category name",
      "confidence": 85,
      "reason": "why this category fits"
    }
  ]
}

Respond only with the JSON object, no other text.`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GPT_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  const text = data["choices"][0]["message"]["content"];
  return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
}

async function chooseBestCategory(customerQuery, intent, categories) {
  const prompt = `You are a customer service decision system for a bank. Based on all available information, choose the single most appropriate category.

Customer Query: "${customerQuery}"

Interpreted Intent: ${JSON.stringify(intent)}

Suggested Categories: ${JSON.stringify(categories)}

Task: Select the ONE best category from the suggestions. Consider:
- The confidence scores
- The customer's primary intent
- The specificity of the query

Format your response as JSON:
{
  "selected_category": "exact category name",
  "confidence": 95,
  "reasoning": "why this is the best choice"
}

Respond only with the JSON object, no other text.`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GPT_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  const text = data["choices"][0]["message"]["content"];
  return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
}

async function extractDetails(customerQuery, bestCategory) {
  const prompt = `You are a customer service information extraction system for a bank. Extract relevant details from the customer query based on the selected category.

Customer Query: "${customerQuery}"

Selected Category: ${bestCategory.selected_category}

Task: Extract any specific details mentioned in the query that are relevant to this category. Look for:
- For Transaction Inquiry: transaction date, amount, merchant name, transaction type
- For Card Services: card type, card number (last 4 digits), issue type
- For Account Access: problem type, account type
- For Billing Issue: charge amount, date, description
- For Account Statement: time period, statement type
- For Loan Inquiry: loan type, amount, purpose
- For Account Opening: account type, initial deposit
- For General Information: topic of inquiry

Format your response as JSON:
{
  "extracted_details": {
    "field_name": "value or null if not mentioned"
  },
  "missing_information": ["list", "of", "missing", "critical", "details"]
}

Respond only with the JSON object, no other text.`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GPT_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  const text = data["choices"][0]["message"]["content"];
  return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
}

async function generateResponse(customerQuery, bestCategory, details) {
  const prompt = `You are a helpful bank customer service agent. Generate a short, appropriate response to the customer.

Customer Query: "${customerQuery}"

Category: ${bestCategory.selected_category}

Extracted Details: ${JSON.stringify(details)}

Task: Generate a response that:
1. Acknowledges the customer's request
2. Addresses their specific concern based on the category
3. If information is missing, politely asks for it
4. Is professional, empathetic, and concise (2-4 sentences)
5. Provides next steps or resolution path

Format your response as JSON:
{
  "response_text": "your response here",
  "requires_followup": true/false,
  "suggested_action": "what should happen next"
}

Respond only with the JSON object, no other text.`;

  const response = await fetch(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${GPT_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-4o",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
      }),
    }
  );

  const data = await response.json();
  const text = data["choices"][0]["message"]["content"];
  return JSON.parse(text.replace(/```json\n?|\n?```/g, ""));
}

async function testPromptChain() {
  const testQueries = [
    "I see a charge for $49.99 on my card that I don't recognize from yesterday",
    "How do I open a savings account?",
    "I can't log into my account, it says my password is wrong",
  ];

  console.log("Testing Prompt Chain System\n");
  console.log("=".repeat(80));

  for (const query of testQueries) {
    console.log(`\nTest Query: "${query}"\n`);
    console.log("-".repeat(80));

    try {
      const results = await runPromptChain(query);

      results.forEach((result) => {
        console.log(`\n${result.stage}. ${result.name}:`);
        console.log(JSON.stringify(result.output, null, 2));
      });

      console.log("\n" + "=".repeat(80));
    } catch (error) {
      console.error(`Error processing query: ${error.message}`);
    }
  }
}

async function interactiveMode() {
  const readline = require("readline");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  console.log("\n" + "=".repeat(80));
  console.log("🏦 Bank Customer Support - Prompt Chain System");
  console.log("=".repeat(80));
  console.log("\nType your customer query and press Enter.");
  console.log("Type 'exit' or 'quit' to close the program.\n");

  const askQuestion = () => {
    rl.question("Customer Query: ", async (query) => {
      if (query.toLowerCase() === "exit" || query.toLowerCase() === "quit") {
        console.log(
          "\n Thank you for using the Customer Support System. Goodbye! \n"
        );
        rl.close();
        return;
      }

      if (!query.trim()) {
        console.log("Please enter a valid query.\n");
        askQuestion();
        return;
      }

      console.log("\n" + "-".repeat(80));
      console.log("Processing your query...\n");

      try {
        const results = await runPromptChain(query);

        results.forEach((result) => {
          console.log(`\n Stage ${result.stage}: ${result.name}`);
          console.log("-".repeat(40));
          console.log(JSON.stringify(result.output, null, 2));
        });

        console.log("\n" + "=".repeat(80) + "\n");
      } catch (error) {
        console.error(`Error processing query: ${error.message}`);
      }

      askQuestion();
    });
  };

  askQuestion();
}

if (typeof window === "undefined") {
  const args = process.argv.slice(2);

  if (args.length === 0) {
    interactiveMode().catch(console.error);
  } else if (args[0] === "--test") {
    testPromptChain().catch(console.error);
  } else {
    const query = args.join(" ");
    console.log(`Processing query: "${query}"`);
    console.log("=".repeat(80));

    runPromptChain(query)
      .then((results) => {
        results.forEach((result) => {
          console.log(`\n${result.stage}. ${result.name}:`);
          console.log(JSON.stringify(result.output, null, 2));
        });
      })
      .catch((error) => {
        console.error(`Error: ${error.message}`);
        process.exit(1);
      });
  }
}
