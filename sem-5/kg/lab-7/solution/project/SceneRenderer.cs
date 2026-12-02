using OpenTK;
using OpenTK.Graphics;
using OpenTK.Graphics.OpenGL;
using System;

namespace project
{
    public class SceneRenderer
    {
        private readonly Color4 _backgroundColor = new Color4(0.12f, 0.14f, 0.18f, 1.0f);

        public void Initialize()
        {
            GL.ClearColor(_backgroundColor);
            GL.Enable(EnableCap.DepthTest);
            GL.DepthFunc(DepthFunction.Less);

            GL.Enable(EnableCap.Lighting);
            GL.Enable(EnableCap.Light0);
            GL.Enable(EnableCap.ColorMaterial);
            GL.ColorMaterial(MaterialFace.FrontAndBack, ColorMaterialParameter.AmbientAndDiffuse);

            float[] lightPosition = { 3.0f, 5.0f, 4.0f, 1.0f };
            float[] lightAmbient = { 0.3f, 0.3f, 0.3f, 1.0f };
            float[] lightDiffuse = { 0.8f, 0.8f, 0.8f, 1.0f };

            GL.Light(LightName.Light0, LightParameter.Position, lightPosition);
            GL.Light(LightName.Light0, LightParameter.Ambient, lightAmbient);
            GL.Light(LightName.Light0, LightParameter.Diffuse, lightDiffuse);

            SetupFog();
        }

        private void SetupFog()
        {
            GL.Enable(EnableCap.Fog);
            GL.Fog(FogParameter.FogMode, (int)FogMode.Linear);

            float[] fogColor = { _backgroundColor.R, _backgroundColor.G, _backgroundColor.B, _backgroundColor.A };
            GL.Fog(FogParameter.FogColor, fogColor);

            GL.Fog(FogParameter.FogStart, 3.5f);
            GL.Fog(FogParameter.FogEnd, 7.5f);
        }

        public void UpdateProjection(int width, int height)
        {
            if (height <= 0) height = 1;

            GL.Viewport(0, 0, width, height);
            double aspectRatio = (double)width / height;

            GL.MatrixMode(MatrixMode.Projection);
            GL.LoadIdentity();

            Matrix4 perspective = Matrix4.CreatePerspectiveFieldOfView(
                MathHelper.DegreesToRadians(45.0f),
                (float)aspectRatio,
                0.1f,
                50.0f
            );
            GL.LoadMatrix(ref perspective);

            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();
        }

        public void Render(RotationController controller)
        {
            GL.Clear(ClearBufferMask.ColorBufferBit | ClearBufferMask.DepthBufferBit);
            GL.MatrixMode(MatrixMode.Modelview);
            GL.LoadIdentity();

            GL.PushMatrix();
            GL.Translate(0.0f, 0.0f, -5.5f);
            GL.Rotate(controller.SceneAngleX, 1.0f, 0.0f, 0.0f);
            GL.Rotate(controller.SceneAngleY, 0.0f, 1.0f, 0.0f);

            RenderOpaqueObjects(controller.OrbitAngle);
            RenderTransparentObjects();

            GL.PopMatrix();
        }

        private static void RenderOpaqueObjects(float orbitAngle)
        {
            GL.Disable(EnableCap.Blend);

            float orbitRadius = 2.2f;

            GL.PushMatrix();
            GL.Rotate(orbitAngle, 0.0f, 1.0f, 0.0f);
            GL.Translate(orbitRadius, 0.0f, 0.0f);
            GL.Rotate(orbitAngle * 2.0f, 1.0f, 1.0f, 0.0f);
            GL.Color4(0.9f, 0.3f, 0.2f, 1.0f);
            Primitives.DrawOctahedron(0.5f);
            GL.PopMatrix();

            GL.PushMatrix();
            GL.Rotate(orbitAngle + 180.0f, 0.0f, 1.0f, 0.0f);
            GL.Translate(orbitRadius, 0.0f, 0.0f);
            GL.Rotate(orbitAngle * 1.5f, 0.0f, 1.0f, 1.0f);
            GL.Color4(0.2f, 0.7f, 0.9f, 1.0f);
            Primitives.DrawCone(0.5f, 1.0f, 24);
            GL.PopMatrix();
        }

        private static void RenderTransparentObjects()
        {
            GL.Enable(EnableCap.Blend);
            GL.BlendFunc(BlendingFactor.SrcAlpha, BlendingFactor.OneMinusSrcAlpha);

            GL.PushMatrix();
            GL.Rotate(90.0f, 1.0f, 0.0f, 0.0f);
            GL.Color4(0.4f, 0.8f, 0.4f, 0.45f);
            Primitives.DrawTorus(1.1f, 0.35f, 32, 16);
            GL.PopMatrix();

            GL.Disable(EnableCap.Blend);
        }
    }
}