// incoming img first we save on our server and then on cloudinary

import { v2 as cloudinary } from 'cloudinary';
import fs from "fs"
import dotenv from "dotenv"
import { errorMonitor } from 'events';

dotenv.config()

// configure cloudinary
cloudinary.config({ 
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME, 
        api_key: process.env.CLOUDINARY_API_KEY, 
        api_secret: process.env.CLOUDINARY_API_SECRET
    });

const uploadOnCloudinary = async(localFilePath) => {
    try {
        if(!localFilePath) return null
        const respone =  await cloudinary.uploader.upload(
            localFilePath, {
                resource_type: "auto"
            }
        )
        console.log("File uploaded on cloudinary. File src:", respone.url);
        // once the file is uploaded, we would like to delete it from our server
        fs.unlinkSync(localFilePath)
        return respone
    } catch (error) {
        console.log("Error on Cloudinary", error);
        fs.unlinkSync(localFilePath)
        return null
    }
}  

const deleteFromCloudinary = async (publicId) => {
    try {
        const result = await cloudinary.uploader.destroy(publicId)
        console.log("Deleted from cloudinary. Public id", publicId);
        
    } catch (error) {
        console.log("Error deleting from cloudinary", error);
        return null
    }
}

export {uploadOnCloudinary, deleteFromCloudinary}