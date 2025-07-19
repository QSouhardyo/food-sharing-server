const express = require("express");
const cors = require("cors");
const admin = require("firebase-admin");
const { MongoClient, ServerApiVersion, ObjectId, ChangeStream } = require("mongodb");
const dotenv = require("dotenv");
dotenv.config();


var serviceAccount = require("./admin-key.json");

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

// const serviceAccount = require("./admin-key.json");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

const uri = "mongodb+srv://scic_DBuser:glvB8cG9sZk0aqTC@cluster0.zihmzeh.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0";

// Create a MongoClient with a MongoClientOptions object to set the Stable API version
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});


// middleware/firebaseAuth.js


const verifyFirebaseToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    const idToken = authHeader.split('Bearer ')[1];

    try {
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        req.firebaseUser = decodedToken; // You can now access user info in `req.user`
        next();
    } catch (error) {
        console.error('Token verification failed:', error);
        return res.status(401).json({ message: 'Invalid token' });
    }
};





async function run() {
    const db = client.db("food_sharing");
    const foodsCollection = db.collection("foods");

    try {



        app.post('/add-food', verifyFirebaseToken, async (req, res) => {
            const data = req.body;
            const result = await foodsCollection.insertOne(data)
            res.send(result);

        })

        app.get('/available-foods', async (req, res) => {
            const query = { status: "available" }
            const cursor = foodsCollection.find(query).sort({ expiredDate: 1 });
            const result = await cursor.toArray();
            res.send(result);

        })

        // Get single food by id
        app.get('/food/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) };
            const food = await foodsCollection.findOne(query);
            res.send(food);
        });

        // Update food to requested status with notes and requester email
        app.patch('/request/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const update = {
                status: "requested",
                requestedBy: req.body.requestedBy,
                requestDate: req.body.requestDate,
                additionalNotes: req.body.additionalNotes,
            };
            const result = await foodsCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: update }
            );
            res.send(result);
        });



        app.get('/my-food-request', verifyFirebaseToken, async (req, res) => {
            const email = req.query.email;

            if (!email) {
                return res.status(400).json({ message: "Email query parameter is required" });
            }

            const query = { status: "requested", requestedBy: email };
            const requestedFoods = await foodsCollection.find(query).toArray();

            res.send(requestedFoods);
        });

        app.get('/my-foods', verifyFirebaseToken, async (req, res) => {
            const email = req.query.email;
            const foods = await foodsCollection.find({ donorEmail: email }).toArray();
            res.send(foods);
        });



        app.put('/food/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const updatedData = req.body;

            const result = await foodsCollection.updateOne(
                { _id: new ObjectId(id) },
                { $set: updatedData }
            );

            res.send(result);
        });



        app.delete('/foods/:id', verifyFirebaseToken, async (req, res) => {
            const id = req.params.id;
            const result = await foodsCollection.deleteOne({ _id: new ObjectId(id) });
            res.send(result);
        });


        app.get('/featured-foods', async (req, res) => {
            const query = { status: "available" }
            const cursor = booksCollection.find(query).sort({ createdAt: -1 }).limit(6);
            const result = await cursor.toArray();
            res.send(result);

        })





        console.log("connected");

    } finally {
    }
}

run().catch(console.dir);



app.get("/", async (req, res) => {
    res.send("Server is running!");
});



app.listen(PORT, () => {
    console.log(`Server is listening on port ${PORT}`);
});




