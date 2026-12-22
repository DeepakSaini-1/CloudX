const express = require("express");
const pool = require("./config/db");
const minioClient = require("./config/minio");
const multer = require("multer");

const app = express();

const PORT = 3000;

app.use(express.json());

const upload = multer({
    storage: multer.memoryStorage()
});

app.get("/", (req, res) => {
    res.json({
        message: "Cloud Platform API is running"
    });
});

app.get("/api/health", (req, res) => {
    res.json({
        status: "UP",
        service: "cloud-platform-api"
    });
});

app.get("/api/database", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");

        res.json({
            status: "connected",
            database: "cloudx",
            time: result.rows[0].now
        });
    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: "error",
            message: "Database connection failed"
        });
    }
});

app.get("/api/storage/status", async (req, res) => {
    try {
        const buckets = await minioClient.listBuckets();

        res.json({
            status: "connected",
            service: "minio",
            buckets: buckets.map(bucket => bucket.name)
        });

    } catch (error) {
        console.error("MinIO error:", error);

        res.status(500).json({
            status: "error",
            message: "MinIO connection failed"
        });
    }
});

app.post("/api/storage/buckets", async (req, res) => {
    try {
        const { name } = req.body;

        if (!name) {
            return res.status(400).json({
                status: "error",
                message: "Bucket name is required"
            });
        }

        const exists = await minioClient.bucketExists(name);

        if (exists) {
            return res.status(409).json({
                status: "error",
                message: "Bucket already exists"
            });
        }

        await minioClient.makeBucket(name);

        res.status(201).json({
            status: "created",
            bucket: name
        });

    } catch (error) {
        console.error("Bucket creation error:", error);

        res.status(500).json({
            status: "error",
            message: "Failed to create bucket"
        });
    }
});

// List all storage buckets
app.get("/api/storage/buckets", async (req, res) => {

  try {
    const buckets = await minioClient.listBuckets();

    res.json({
      status: "success",
      count: buckets.length,
      buckets: buckets.map((bucket) => ({
        name: bucket.name,
        creationDate: bucket.creationDate,
      })),
    });
  } catch (error) {
    console.error("List buckets error:", error);

    res.status(500).json({
      status: "error",
      message: "Failed to retrieve storage buckets",
    });
  }
});

app.post(
    "/api/storage/buckets/:bucket/objects",
    upload.single("file"),
    async (req, res) => {
        try {
            const bucket = req.params.bucket;

            if (!req.file) {
                return res.status(400).json({
                    status: "error",
                    message: "File is required"
                });
            }

            const exists = await minioClient.bucketExists(bucket);

            if (!exists) {
                return res.status(404).json({
                    status: "error",
                    message: "Bucket not found"
                });
            }

            await minioClient.putObject(
                bucket,
                req.file.originalname,
                req.file.buffer,
                req.file.size,
                {
                    "Content-Type": req.file.mimetype
                }
            );

            res.status(201).json({
                status: "uploaded",
                bucket: bucket,
                object: req.file.originalname,
                size: req.file.size
            });

        } catch (error) {
            console.error("Upload error:", error);

            res.status(500).json({
                status: "error",
                message: "File upload failed"
            });
        }
    }
);

app.get("/api/storage/buckets/:bucket/objects", async (req, res) => {
    try {
        const bucket = req.params.bucket;
        const objects = [];

        const stream = minioClient.listObjects(bucket, "", true);

        stream.on("data", (object) => {
            objects.push({
                name: object.name,
                size: object.size,
                lastModified: object.lastModified
            });
        });

        stream.on("end", () => {
            res.json({
                status: "success",
                bucket: bucket,
                objects: objects
            });
        });

        stream.on("error", (error) => {
            console.error("List objects error:", error);

            res.status(500).json({
                status: "error",
                message: "Failed to list objects"
            });
        });

    } catch (error) {
        console.error("List objects error:", error);

        res.status(500).json({
            status: "error",
            message: "Failed to list objects"
        });
    }
});

app.get(
    "/api/storage/buckets/:bucket/objects/:object",
    async (req, res) => {
        try {
            const bucket = req.params.bucket;
            const objectName = req.params.object;

            const stat = await minioClient.statObject(
                bucket,
                objectName
            );

            res.setHeader(
                "Content-Type",
                stat.metaData["content-type"] || "application/octet-stream"
            );

            res.setHeader(
                "Content-Length",
                stat.size
            );

            const stream = await minioClient.getObject(
                bucket,
                objectName
            );

            stream.pipe(res);

        } catch (error) {
            console.error("Download error:", error);

            res.status(404).json({
                status: "error",
                message: "Object not found"
            });
        }
    }
);

app.delete(
    "/api/storage/buckets/:bucket/objects/:object",
    async (req, res) => {
        try {
            const bucket = req.params.bucket;
            const objectName = req.params.object;

            await minioClient.removeObject(
                bucket,
                objectName
            );

            res.json({
                status: "deleted",
                bucket: bucket,
                object: objectName
            });

        } catch (error) {
            console.error("Delete object error:", error);

            res.status(500).json({
                status: "error",
                message: "Failed to delete object"
            });
        }
    }
);

app.delete(
    "/api/storage/buckets/:bucket",
    async (req, res) => {
        try {
            const bucket = req.params.bucket;

            const exists = await minioClient.bucketExists(bucket);

            if (!exists) {
                return res.status(404).json({
                    status: "error",
                    message: "Bucket not found"
                });
            }

            await minioClient.removeBucket(bucket);

            res.json({
                status: "deleted",
                bucket: bucket
            });

        } catch (error) {
            console.error("Delete bucket error:", error);

            res.status(500).json({
                status: "error",
                message: "Failed to delete bucket"
            });
        }
    }
);

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Cloud Platform API running on port ${PORT}`);
});
