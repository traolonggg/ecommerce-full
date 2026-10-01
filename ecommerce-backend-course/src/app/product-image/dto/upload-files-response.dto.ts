export class UploadedFileDto {
    originalName: string;
    filename: string;
    path: string;
    publicUrl: string;
    size: number;
    mimetype: string;
}

export class UploadFilesResponseDto {
    files: UploadedFileDto[];
    message: string;
}
