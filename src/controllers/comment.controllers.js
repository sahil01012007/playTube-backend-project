import mongoose from "mongoose"
import {Comment} from "../models/comment.models.js"
import{Video} from "../models/video.models.js"
import {ApiError} from "../utils/ApiError.js"
import {ApiResponse} from "../utils/ApiResponse.js"
import {asyncHandler} from "../utils/asyncHandler.js"

const getVideoComments = asyncHandler(async (req, res) => {
    //TODO: get all comments for a video
    const {videoId} = req.params
    const {page = 1, limit = 10} = req.query

    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId")
    }

    const videoExists = await Video.exists({ _id: videoId })
    if (!videoExists) {
        throw new ApiError(404, "Video not found")
    }

    const skip = (Number(page) - 1) * Number(limit)

    const comments = await Comment.aggregate(
        [
            {
                $match:{
                    video: new mongoose.Types.ObjectId(videoId)
                }
            },
            {
            $lookup: {
                from: "users",
                localField: "owner",
                foreignField: "_id",
                as: "ownerDetails",
                pipeline: [
                    {
                        $project: {
                            username: 1,
                            fullname: 1,
                            avatar: 1
                        }
                    }
                ]
            }
        },
        {
            $sort: {
                createdAt: -1
            }
        },
        { $skip: skip },
        { $limit: Number(limit) }
        ]
    )

    const totalComments = await Comment.countDocuments({ video: videoId })

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                comments,
                totalComments,
                page: Number(page),
                totalPages: Math.ceil(totalComments / Number(limit))
            },
            "Comments fetched successfully"
        )
    )

})

const addComment = asyncHandler(async (req, res) => {
    // TODO: add a comment to a video
    const {videoId} = req.params
    const {content} = req.body
    if (!mongoose.isValidObjectId(videoId)) {
        throw new ApiError(400, "Invalid videoId")
    }
    if(!content){
        throw new ApiError(403, "content not found")
    }

    const video = await Video.findById(videoId)
    if(!video){
        throw new ApiError(403, "video not found")
    }

    const comment = await Comment.create({
        content,
        video: videoId,
        owner: new mongoose.Types.ObjectId(req.user?._id)
    })

    if(!comment){
        throw new ApiError(403, "comment not found")
    }

    return res
        .status(200)
        .json( new ApiResponse(200, comment, "Comment added successfully"))

})

const updateComment = asyncHandler(async (req, res) => {
    // TODO: update a comment
    const {commentId} = req.params
    const {content} = req.body

    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId")
    }
    if(!content){
        throw new ApiError(403, "content not found")
    }

    const comment = await Comment.findById(commentId)

    if (!comment) throw new ApiError(404, "Comment not found")

    if (comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You can only update your own comments")
    }   

    const updatedComment = await Comment.findByIdAndUpdate(commentId,
        {
            $set: {
                content
            }
        },
        {new: true}
    )

    if(!updatedComment){
        throw new ApiError(403, "error occured while updating comment")
    }

    return res
        .status(200)
        .json(new ApiResponse(200, updatedComment, "Comment updated successfully"))

})

const deleteComment = asyncHandler(async (req, res) => {
    // TODO: delete a comment
    const {commentId} = req.params
    if (!mongoose.isValidObjectId(commentId)) {
        throw new ApiError(400, "Invalid commentId")
    }

    const comment = await Comment.findById(commentId)

    if(!comment) throw new ApiError(404, "Comment not found")

    if(comment.owner.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "You can only delete your own comments")
    }
    await comment.remove()

    return res
        .status(200)
        .json( new ApiResponse(200, {}, "Comment deleted successfully"))
})

export {
    getVideoComments, 
    addComment, 
    updateComment,
     deleteComment
    }