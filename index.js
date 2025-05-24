require('dotenv').config();
const express = require('express');
const cors = require('cors');

const corsOptions = {
  origin: [
    'https://foodish-client-side.web.app', // your frontend
                  // for local dev, optional
  ],
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  credentials: true,
};

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');

const app = express();
const port = process.env.PORT || 3000;

// Middlewares
app.use(cors(corsOptions));
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', 'https://foodish-client-side.web.app');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.header('Access-Control-Allow-Credentials', 'true');
  next();
});
app.use(express.json());

// MongoDB URI and Client
const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.c0uxcug.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    //await client.connect();

    const db = client.db('foodish_server');
    const recipeCollection = db.collection('recipes');
    const usersCollection = db.collection('users');

    // POST: Add a new recipe
    app.post('/recipes', async (req, res) => {
      try {
        const newRecipe = {
          ...req.body,
          likeCount: parseInt(req.body.likeCount) || 0
        };
        const result = await recipeCollection.insertOne(newRecipe);
        res.status(201).send(result);
      } catch (err) {
        console.error('Error inserting recipe:', err);
        res.status(500).send({ error: 'Failed to insert recipe' });
      }
    });

    // GET: All Recipes
    app.get('/recipes', async (req, res) => {
      try {
        const result = await recipeCollection.find().toArray();
        res.send(result);
      } catch (err) {
        console.error('Failed to fetch recipes:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // ✅ NEW: Get recipes by user email
    app.get('/recipes/user', async (req, res) => {
      try {
        const email = req.query.email;
        if (!email) return res.status(400).send({ error: "Missing user email" });

        const result = await recipeCollection.find({ userEmail: email }).toArray();
        res.send(result);
      } catch (err) {
        console.error('Failed to fetch user recipes:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // ✅ NEW: Update a recipe
    app.put('/recipes/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const updatedRecipe = req.body;

        const result = await recipeCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updatedRecipe }
        );

        if (result.modifiedCount === 0) {
          return res.status(404).send({ message: 'Recipe not found or unchanged' });
        }

        res.send(result);
      } catch (err) {
        console.error('Failed to update recipe:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // ✅ NEW: Delete a recipe
    app.delete('/recipes/:id', async (req, res) => {
      try {
        const id = req.params.id;

        const result = await recipeCollection.deleteOne({ _id: new ObjectId(id) });

        if (result.deletedCount === 0) {
          return res.status(404).send({ message: 'Recipe not found' });
        }

        res.send(result);
      } catch (err) {
        console.error('Failed to delete recipe:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // GET: Top Recipes
    app.get('/recipes/top', async (req, res) => {
      try {
        const result = await recipeCollection.find().sort({ likeCount: -1 }).limit(6).toArray();
        res.send(result);
      } catch (err) {
        console.error('Failed to fetch top recipes:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // GET: Single Recipe by ID
    app.get('/recipes/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const recipe = await recipeCollection.findOne({ _id: new ObjectId(id) });

        if (!recipe) {
          return res.status(404).send({ message: 'Recipe not found' });
        }

        res.send(recipe);
      } catch (err) {
        console.error('Failed to fetch recipe:', err);
        res.status(500).send({ error: 'Invalid ID or Server Error' });
      }
    });

    // PATCH: Like a Recipe
    app.patch('/recipes/like/:id', async (req, res) => {
      try {
        const id = req.params.id;
        const result = await recipeCollection.updateOne(
          { _id: new ObjectId(id) },
          { $inc: { likeCount: 1 } }
        );
        res.send(result);
      } catch (err) {
        console.error('Failed to like recipe:', err);
        res.status(500).send({ error: 'Server Error' });
      }
    });

    // GET: All Users
    app.get('/users', async (req, res) => {
      try {
        const result = await usersCollection.find().toArray();
        res.send(result);
      } catch (err) {
        console.error('Failed to fetch users:', err);
        res.status(500).send({ error: 'Internal Server Error' });
      }
    });

    // POST: Register a User
    app.post('/users', async (req, res) => {
      const { name, email, photo } = req.body;

      try {
        const existingUser = await usersCollection.findOne({ email });

        if (existingUser) {
          return res.status(409).send({ message: 'User already exists' });
        }

        const result = await usersCollection.insertOne({ name, email, photo });
        res.status(201).send(result);
      } catch (err) {
        console.error('Error inserting user:', err);
        res.status(500).send({ message: 'Internal Server Error' });
      }
    });

    // Confirm connection
   // await client.db("admin").command({ ping: 1 });
   // console.log(" Connected to MongoDB!");

  } catch (err) {
    console.error(" MongoDB connection failed:", err);
  }
}

run().catch(console.dir);

// Root Endpoint
app.get('/', (req, res) => {
  res.send('foodish server is cooking.');
});

app.listen(port, () => {
  console.log(`Wow! foodish server is running on port ${port}`);
});
