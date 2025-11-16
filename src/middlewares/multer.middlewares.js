import multer from "multer"; // multer is a middleware

// The disk storage engine gives you full control on storing files to disk.

const storage = multer.diskStorage({
  destination: function (req, file, cb) {   // destination is used to determine within which folder the uploaded files should be stored.
    cb(null, './public/temp')
  },
  filename: function (req, file, cb) {      // filename is used to determine what the file should be named inside the folder.
    // TODO
    //const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    cb(null, file.originalname)
  }
})

export const upload = multer({
    storage
})


/*
So, when a user uploads an image (say via an Express route), multer:

Accepts the incoming file (like profilePic.jpg)

Saves it locally inside public/temp/profilePic.jpg

Makes it accessible through req.file.path in your controller

So now you have a temporary file on your server, not yet on the cloud.
*/
