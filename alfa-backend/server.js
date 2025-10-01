const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
require('dotenv').config();
const cors = require('cors');
const axios = require('axios');

const app = express();
app.use(cors());
app.use(express.json());

// Validação das Chaves de API
if (!process.env.GEMINI_API_KEY || !process.env.PEXELS_API_KEY) {
    console.error("ERRO: Verifique se as variáveis de ambiente GEMINI_API_KEY e PEXELS_API_KEY estão definidas no ficheiro .env.");
    process.exit(1);
}

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash-latest" });

// ROTA Gerador de Histórias
app.post('/generate-story', async (req, res) => {
    // Adicionado para depuração no console do servidor
    console.log("Requisição recebida com os dados:", req.body);
    
    try {
        const { language, age, character, purpose, setting } = req.body;

        if (!language || !age || !character || !purpose || !setting) {
            return res.status(400).json({ error: 'Todos os campos são obrigatórios.' });
        }

        // Prompt reforçado para garantir a consistência do idioma
        const prompt = `
            CRITICAL INSTRUCTION: The entire output, including title, paragraphs, quiz questions, and quiz options, MUST be in the ${language} language. DO NOT use any other language.

            Generate a children's story for a ${age}-year-old child.
            - Language: ${language}
            - Main Character: ${character}
            - Setting: ${setting}
            - Lesson: ${purpose}

            Follow this output format EXACTLY, without any extra formatting like markdown:
            
            TÍTULO: [Title of the story here, in ${language}]
            
            PARÁGRAFO 1: [Text of the first paragraph, in ${language}]
            IMAGEM 1: [Three simple keywords in English for the scene, e.g., happy little fox, magic forest]
            
            PARÁGRAFO 2: [Text of the second paragraph, in ${language}]
            IMAGEM 2: [Three simple keywords in English for the scene]
            
            PARÁGRAFO 3: [Text of the third paragraph, in ${language}]
            IMAGEM 3: [Three simple keywords in English for the scene]
            
            PARÁGRAFO 4: [Text of the fourth paragraph, in ${language}]
            IMAGEM 4: [Three simple keywords in English for the scene]
            
            PARÁGRAFO 5: [Text of the fifth paragraph, in ${language}]
            IMAGEM 5: [Three simple keywords in English for the scene]

            QUIZ 1: [Question 1, in ${language}]? (a) Option A (b) Option B (c) Option C | RESPOSTA: [a, b, or c]
            QUIZ 2: [Question 2, in ${language}]? (a) Option A (b) Option B (c) Option C | RESPOSTA: [a, b, or c]
            QUIZ 3: [Question 3, in ${language}]? (a) Option A (b) Option B (c) Option C | RESPOSTA: [a, b, or c]
        `;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        // Parse do texto da IA
        const lines = text.split('\n').filter(line => line.trim() !== '');
        const title = lines.find(line => line.startsWith('TÍTULO:')).replace('TÍTULO:', '').trim();
        const paragraphs = lines.filter(line => line.startsWith('PARÁGRAFO')).map(line => line.split(/PARÁGRAFO \d: /)[1].trim());
        const imageDescriptions = lines.filter(line => line.startsWith('IMAGEM')).map(line => line.split(/IMAGEM \d: /)[1].trim());

        const quiz = lines.filter(line => line.startsWith('QUIZ')).map(line => {
            const [questionPart, answerPart] = line.split('| RESPOSTA:');
            const questionText = questionPart.replace(/QUIZ \d: /, '').split('?')[0] + '?';
            const optionsMatch = questionPart.match(/\(a\)\s*(.*?)\s*\(b\)\s*(.*?)\s*\(c\)\s*(.*)/);
            if (!optionsMatch) {
                throw new Error("Formato de opções do quiz inválido na resposta da IA.");
            }
            const options = { 
                a: optionsMatch[1].trim(), 
                b: optionsMatch[2].trim(), 
                c: optionsMatch[3].trim().replace(/\| RESPOSTA:.*$/, '').trim()
            };
            return { question: questionText, options: options, answer: answerPart.trim() };
        });

        if (!title || paragraphs.length < 5 || imageDescriptions.length < 5 || quiz.length < 3) {
             throw new Error("A IA não retornou os dados no formato esperado.");
        }
        
        const imagePromises = imageDescriptions.map(async (query) => {
            try {
                const searchQuery = `children drawing ${query}`;
                const searchUrl = `https://api.pexels.com/v1/search?query=${encodeURIComponent(searchQuery)}&per_page=1&orientation=landscape`;
                
                const pexelsResponse = await axios.get(searchUrl, {
                    headers: { 'Authorization': process.env.PEXELS_API_KEY }
                });

                if (pexelsResponse.data.photos.length > 0) {
                    return pexelsResponse.data.photos[0].src.medium;
                }
                const fallbackUrl = `https://api.pexels.com/v1/search?query=cartoon&per_page=1&orientation=landscape`;
                const fallbackResponse = await axios.get(fallbackUrl, {
                     headers: { 'Authorization': process.env.PEXELS_API_KEY }
                });
                if(fallbackResponse.data.photos.length > 0) {
                    return fallbackResponse.data.photos[0].src.medium;
                }
                
                return 'https://picsum.photos/400/300';
            } catch (error) {
                console.error("Erro ao buscar imagem na Pexels:", error.message);
                return 'https://picsum.photos/400/300';
            }
        });

        const images = await Promise.all(imagePromises);

        const jsonResponse = { story: { title, paragraphs, images }, quiz };
        res.json(jsonResponse);

    } catch (error) {
        console.error("Erro detalhado no servidor:", error);
        res.status(500).json({ error: 'Não foi possível processar a resposta da IA: ' + error.message });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}. Aguardando requisições...`);
});