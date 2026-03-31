const mongoose = require('mongoose');

const snippetSchema = new mongoose.Schema({
    title: {
        type: String,
        required: [true, 'Please provide a title for the snippet'],
        trim: true,
        maxlength: [100, 'Title cannot be more than 100 characters']
    },
    code: {
        type: String,
        required: [true, 'Please provide the code content'],
    },
    programmingLanguage: {
        type: String,
        required: [true, 'Please specify the programming language'],
        lowercase: true,
        enum: {
            values: ['javascript', 'python', 'css', 'html', 'sql', 'bash', 'other'],
            message: '{VALUE} is not a supported language'
        }
    },
    tags: {
        type: [String],
        default: []
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
}, {
    timestamps: true
});

snippetSchema.index({ title: 'text', code: 'text' });
snippetSchema.index({ tags: 1 });

module.exports = mongoose.model('Snippet', snippetSchema);
