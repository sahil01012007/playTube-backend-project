import mongoose, {isValidObjectId} from "mongoose"
import {Video} from "../models/video.models.js"
import {User} from "../models/user.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"
import {uploadOnCloudinary, deleteFromCloudinary} from "../utils/cloudinary.js"


const getAllVideos = asyncHandler(async (req, res) => {
    let { page = 1, limit = 10, query = "", sortBy = "createdAt", sortType = "desc", userId } = req.query;
    page = Number(page);
    limit = Number(limit);
    const skip = (page - 1) * limit;

    const filter = { isPublished: true };

    if (query) {
        filter.title = { $regex: query, $options: "i" }; // case-insensitive search
    }
    if (userId && isValidObjectId(userId)) {
        filter.owner = new mongoose.Types.ObjectId(userId);
    }

    const videos = await Video.find(filter)
        .sort({ [sortBy]: sortType === "asc" ? 1 : -1 })
        .skip(skip)
        .limit(limit);

    const totalVideos = await Video.countDocuments(filter);
    const totalPages = Math.ceil(totalVideos / limit);

    return res.status(200).json(
        new ApiResponse(200, { videos, page, totalPages, totalVideos }, "Videos fetched successfully")
    );
});

const publishAVideo = asyncHandler(async (req, res) => {
    const { title, description} = req.body
    // TODO: get video, upload to cloudinary, create video

    if(!title || !description){
        throw new ApiError(403, "title or description not found")
    }

    const videoLocalPath = req.files?.videoFile?.[0]?.path
    const thumbnailLocalPath = req.files?.thumbnail?.[0]?.path

    if(!videoLocalPath){
        throw new ApiError (400, "Video file is missing")
    }
    if(!thumbnailLocalPath){
        throw new ApiError (400, "Thumbnail file is missing")
    }

    let videoFile;
        try {
            videoFile = await uploadOnCloudinary(videoLocalPath)
            console.log("Uploaded videoFile", videoFile);
            
        } catch (error) {
            console.log("Error uploading videoFile", error);
            throw new ApiError (500, "Failed to upload videoFile")
        }
    let thumbnail;
        try {
            thumbnail = await uploadOnCloudinary(thumbnailLocalPath)
            console.log("Uploaded thumbnail", thumbnail);
            
        } catch (error) {
            console.log("Error uploading thumbnail", error);
            throw new ApiError (500, "Failed to upload thumbnail")
        }   

    try {
        const video = await Video.create({
            title,
            description,
            videoFile: {
                url: videoFile?.url,
                public_id: videoFile?.public_id
            },
            thumbnail: {
                url: thumbnail?.url || "",
                public_id: thumbnail?.public_id || ""
            },
            duration: videoFile?.duration || 0,
            views: 0,
            isPublished: true,
            owner: req.user?._id
            
        })
    
        if(!video){
            throw new ApiError (500, "Something went wrong while publishing the video")
        }
    
        return res
            .status(201)
            .json( new ApiResponse( 201, video, "Video published successfully"))
    
    } catch (error) {
        console.log("Video publishing failed");

        try {
            if(videoFile){
                await deleteFromCloudinary(videoFile.public_id)
            }
        } catch (error) {
            throw new ApiError(406, "videoFile not deleted from cloudinary")
        }
        try {
            if(thumbnail){
                await deleteFromCloudinary(thumbnail.public_id)
            }
        } catch (error) {
            throw new ApiError(406, "thumbnail not deleted from cloudinary")
        }

        throw new ApiError (500, "Something went wrong while publishing the video, hence videoFile and thumbnail were deleted")
    }    


})

const getVideoById = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: get video by id
    if (!isValidObjectId(videoId)) {
    throw new ApiError(400, "Invalid video ID")
}


    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, video, "Video fetched successfully")
        )
    
})

const updateVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: update video details like title, description, thumbnail
    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)

    if (!video) {
        throw new ApiError(404, "Video not found");
    }

    if(video.owner.toString() !== req.user._id.toString())
    throw new ApiError(403, "Unauthorized")

    const { title, description} = req.body

    if(!title || !description){
        throw new ApiError(403, "title or description not found")
    }

    const updateData = { title, description };

    const thumbnailLocalPath = req.file?.path

    if (thumbnailLocalPath) {
        if(video.thumbnail?.public_id){
            try {
                await deleteFromCloudinary(video.thumbnail.public_id)
            } catch (error) {
                console.error("Failed to delete old thumbnail:", error.message);
            }
        }
    
        const thumbnail = await uploadOnCloudinary(thumbnailLocalPath)
    
        if(!thumbnail.url){
                throw new ApiError(500, "Something went wrong while uploading thumbnail")
        }

        updateData.thumbnail = {
            url: thumbnail.url,
            public_id: thumbnail.public_id
        }
    
    }
    const updatedVideo = await Video.findByIdAndUpdate(
        videoId,
        {
        $set: updateData
    },
    {new: true}
    )

    return res
            .status(200)
            .json(
                new ApiResponse(
                    200,
                    updatedVideo, 
                    "Video updated successfully"
                )
            )

})

const deleteVideo = asyncHandler(async (req, res) => {
    const { videoId } = req.params
    //TODO: delete video
    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }

    const video = await Video.findById(videoId)

    if(!video) throw new ApiError(404, "Video not found")

    if(video.owner.toString() !== req.user._id.toString())
        throw new ApiError(403, "Unauthorized")

    const deletedVideo = await Video.findByIdAndDelete(videoId)

    if(!deletedVideo){
        throw new ApiError(400, "Video not deleted")
    }

    if(deletedVideo.thumbnail?.public_id){
        try {
            await deleteFromCloudinary(deletedVideo.thumbnail.public_id)
        } catch (error) {
            console.error("Failed to delete thumbnail:", error.message);
        }
    }
    if(deletedVideo.videoFile?.public_id){
        try {
            await deleteFromCloudinary(deletedVideo.videoFile.public_id)
        } catch (error) {
            console.error("Failed to delete videoFile:", error.message);
        }
    }

    return res
        .status(200)
        .json( new ApiResponse(200, {}, "Video deleted succesfully"))
})

const togglePublishStatus = asyncHandler(async (req, res) => {
    
    const { videoId } = req.params
    if (!isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid video ID")
    }


    const video = await Video.findById(videoId)

    if(!video){
        throw new ApiError(404, "Video not found")
    }

    if(video.owner.toString() !== req.user._id.toString()){
        throw new ApiError(403, "Unauthorized")
    }

    video.isPublished = !video.isPublished

    await video.save({validateBeforeSave: false})

    return res
        .status(200)
        .json(
            new ApiResponse(200, video, "Publish status toggled successfully")
        )
})

export {
    getAllVideos,
    publishAVideo,
    getVideoById,
    updateVideo,
    deleteVideo,
    togglePublishStatus
}