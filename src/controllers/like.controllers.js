import mongoose, {isValidObjectId} from "mongoose"
import {Like} from "../models/likes.models.js"
import {Video} from "../models/video.models.js"
import { Comment } from "../models/comment.models.js"
import {Tweet} from "../models/tweet.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const toggleVideoLike = asyncHandler(async (req, res) => {
    const {videoId} = req.params
    //TODO: toggle like on video
    if (!isValidObjectId(videoId)) {
        
        throw new ApiError(400, "Invalid videoId!");
    }

    const video = await Video.findById(videoId)
    if(!video){
        throw new ApiError(404, "Video not found");
    }

    const alreadyLiked = await Like.findOne({video: videoId, likedBy: req.user?._id})

    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked._id)
        return res
            .status(200)
            .json(new ApiResponse(200, {liked: false}, "Video unliked successfully"))
    }

    const like = await Like.create({
        video: videoId,
        likedBy: req.user?._id
    })

    return res
        .status(200)
        .json(new ApiResponse(200, {liked:true}, "Video like successfully"))

})

const toggleCommentLike = asyncHandler(async (req, res) => {
    const {commentId} = req.params
    //TODO: toggle like on comment

    if (!isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId!");
    }

    const comment = await Comment.findById(commentId)

    if(!comment){
        throw new ApiError(404, "Comment not found");
    }

    const alreadyLiked = await Like.findOne({comment: commentId, likedBy: req.user?._id})

    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked._id)
        return res
            .status(200)
            .json(new ApiResponse(200, {liked: false}, "Comment unliked successfully"))
    }

    const like = await Like.create({
        comment: commentId,
        likedBy: req.user?._id
    })

    return res
        .status(200)
        .json(new ApiResponse(200, {liked:true}, "Comment like successfully"))

})

const toggleTweetLike = asyncHandler(async (req, res) => {
    const {tweetId} = req.params
    //TODO: toggle like on tweet

    if (!isValidObjectId(tweetId)) {
        throw new ApiError(400, "Invalid tweetId!");
    }

    const tweet = await Tweet.findById(tweetId)

    if(!tweet){
        throw new ApiError(404, "Tweet not found");
    }

    const alreadyLiked = await Like.findOne({tweet: tweetId, likedBy: req.user?._id})

    if(alreadyLiked){
        await Like.findByIdAndDelete(alreadyLiked._id)
        return res
            .status(200)
            .json(new ApiResponse(200, {liked: false}, "Tweet unliked successfully"))
    }

    const like = await Like.create({
        tweet: tweetId,
        likedBy: req.user?._id
    })

    return res
        .status(200)
        .json(new ApiResponse(200, {liked:true}, "Tweet like successfully"))
}
)

const getLikedVideos = asyncHandler(async (req, res) => {
    //TODO: get all liked videos
    const likedVideos = await Like.aggregate(
        [
            {
                $match: {
                    likedBy: new mongoose.Types.ObjectId(req.user._id),
                    video: { $exists: true, $ne: null }
                }
            },
            {
                $lookup: {
                    from: "videos",
                    localField: "video",
                    foreignField: "_id",
                    as: "videoDetails"
                }
            },
        ]
    )

    return res 
        .status(200)
        .json(new ApiResponse(200, likedVideos, "Got all liked videos"))
})

export {
    toggleCommentLike,
    toggleTweetLike,
    toggleVideoLike,
    getLikedVideos
}