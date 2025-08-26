import * as cheerio from "cheerio";
import Replicate from "replicate";
import dotenv from "dotenv";
dotenv.config();

async function getSummaryFromAI(instructions, data) {
    const replicate = new Replicate({
        auth: process.env.REPLICATE_API_TOKEN,
        userAgent: "https://www.npmjs.com/package/create-replicate",
    });
    const model =
        "ibm-granite/granite-3.3-8b-instruct:3ff9e6e20ff1f31263bf4f36c242bd9be1acb2025122daeefe2b06e883df0996";
    const input = {
        top_k: 50,
        top_p: 0.9,
        prompt: `${instructions}\n\n\n${data}`,
        max_tokens: 512,
        min_tokens: 0,
        temperature: 0.6,
        presence_penalty: 0,
        frequency_penalty: 0,
    };

    const output = await replicate.run(model, { input });
    return output;
}

async function fetchContent() {
    try {
        const URL =
            "https://www.gutenberg.org/cache/epub/205/pg205-images.html";
        const response = await fetch(URL);
        if (!response.ok) {
            throw new Error("error");
        }
        const responseText = await response.text();
        const $ = cheerio.load(responseText);
        const textContent = $("body").text();
        const chunkSize = 8_000;
        const chunkArray = [];
        for (let i = 0; i < textContent.length; i += chunkSize) {
            chunkArray.push(textContent.substring(i, i + chunkSize));
        }
        const instructions = `Using only the provided text, compose a concise summary. Do not add any explanation outside of the summary.`;
        const chunkArraySummarize = [];
        for (let i = 0; i < chunkArray.length; i++) {
            chunkArraySummarize.push(
                getSummaryFromAI(instructions, chunkArray[i])
            );
        }
        const chunckArraySummarizeData = await Promise.all(chunkArraySummarize);
        const instructionsFinalSummarize = `Using only the provided chapter summaries, compose a single, unified summary of the entire document. Your response should only include the unified summary. Do not provide any further explanation.`;
        const chunckArraySummarizeDataString =
            chunckArraySummarizeData.join("\n\n");
        console.log(
            (
                await getSummaryFromAI(
                    instructionsFinalSummarize,
                    chunckArraySummarizeDataString
                )
            ).join("")
        );
    } catch (err) {
        console.log(err);
    }
}
fetchContent();
