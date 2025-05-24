const express = require('express');
const cors = require('cors');
require('dotenv').config();
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const app = express();
const port = process.env.PORT || 3000;


app.use(cors());
app.use(express.json());






const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.c0uxcug.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  }
});

async function run() {
  try {
    // Connect the client to the server	(optional starting in v4.7)
    await client.connect();

const recipeCollection = client.db('foodish_server').collection('recipes');
const usersCollection = client.db('foodish_server').collection('users');

app.post('/recipes', async(req,res) =>{
  const newRecipe = {
    ...req.body,
    likeCount: parseInt(req.body.likeCount) || 0
  };
  const result = await recipeCollection.insertOne(newRecipe);
  res.send(result);
});

// All Recipes
app.get('/recipes', async (req, res) => {
  try {
    const result = await recipeCollection.find().toArray();
    res.send(result);
  } catch (err) {
    console.error("Failed to fetch recipes:", err);
    res.status(500).send({ error: "Internal Server Error" });
  }
});



// Top Recipes
app.get('/recipes/top', async (req, res) => {
  try {
    const result = await recipeCollection
      .find()
      .sort({ likeCount: -1 })
      .limit(6)
      .toArray();
    res.send(result);
  } catch (err) {
    console.error("Failed to fetch top recipes:", err);
    res.status(500).send({ error: "Internal Server Error" });
  }
});



app.get('/recipes/:id',async(req,res)=>{
  const id =req.params.id;
  const query ={_id: new ObjectId(id)}
  const result = await recipeCollection.findOne(query);
  res.send(result);
});

//User related API
app.get('/users',async(req,res)=>{
  const result = await usersCollection.find().toArray();
  res.send(result);
})




app.post('/users', async (req, res) => {
  const { name, email, photo } = req.body;

  try {
    // Check if the user with this email already exists
    const existingUser = await usersCollection.findOne({ email });

    if (existingUser) {
      return res.status(409).send({ message: "User already exists" });
    }

    // If not exists, insert the new user
    const result = await usersCollection.insertOne({ name, email, photo });
    res.status(201).send(result);
  } catch (err) {
    console.error("Error inserting user:", err);
    res.status(500).send({ message: "Internal Server Error" });
  }
});


    // Send a ping to confirm a successful connection
    await client.db("admin").command({ ping: 1 });
    console.log("Pinged your deployment. You successfully connected to MongoDB!");
  } finally {
    // Ensures that the client will close when you finish/error
    //await client.close();
  }
}
run().catch(console.dir);


app.get('/',(req,res) =>{
    res.send('foodish server is cooking.')
})


app.listen(port,() =>{
    console.log(`foodish server is running on port ${port}`)
})